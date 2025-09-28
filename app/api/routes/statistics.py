from collections import defaultdict
from datetime import datetime, timedelta
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import Test, User
from app.dependencies.auth import get_current_user


router = APIRouter(prefix="/statistics", tags=["statistics"])


TIMEFRAME_TO_DAYS: Dict[str, Optional[int]] = {
    "week": 7,
    "month": 30,
    "quarter": 90,
    "all": None,
}


@router.get("/")
async def get_statistics(
    timeframe: str = Query(
        default="all",
        description="Vremenski opseg za koji se vracaju statistike",
        alias="range",
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    normalized_timeframe = timeframe.lower()
    if normalized_timeframe not in TIMEFRAME_TO_DAYS:
        valid = ", ".join(TIMEFRAME_TO_DAYS.keys())
        raise HTTPException(status_code=400, detail=f"Nepodrzan vremenski opseg. Dozvoljeno: {valid}.")

    days = TIMEFRAME_TO_DAYS[normalized_timeframe]
    now = datetime.utcnow()

    query = db.query(Test).filter(
        Test.student_id == current_user.id,
        Test.finished == True,
    )

    if days is not None:
        start_boundary = now - timedelta(days=days)
        query = query.filter(Test.finished_at >= start_boundary)

    tests = query.order_by(Test.finished_at.desc()).all()

    if not tests:
        return {
            "appliedTimeframe": normalized_timeframe,
            "totalTests": 0,
            "averageScore": 0,
            "bestScore": 0,
            "totalTime": 0,
            "subjects": [],
            "recentTests": [],
            "histogram": {
                "binSize": 5,
                "maxPoints": 0,
                "passingThresholdPoints": 0,
                "bins": [],
            },
            "activityHeatmap": [],
            "progress": [],
        }

    total_tests = len(tests)
    scores = []
    total_time_seconds = 0
    heatmap = defaultdict(int)
    max_points_value = 0

    for test in tests:
        if test.max_points and test.max_points > max_points_value:
            max_points_value = test.max_points

        if test.max_points:
            scores.append((test.points_scored / test.max_points) * 100)
        else:
            scores.append(0)

        if test.finished_at and test.started_at:
            total_time_seconds += int((test.finished_at - test.started_at).total_seconds())

        date_key_source = test.finished_at or test.started_at or now
        heatmap[date_key_source.date().isoformat()] += 1

    average_score = round(sum(scores) / len(scores), 2) if scores else 0
    best_score = round(max(scores), 2) if scores else 0

    histogram = build_histogram(tests, max_points_value)

    recent_tests = build_recent_tests(tests)
    progress = build_progress_series(tests)

    return {
        "appliedTimeframe": normalized_timeframe,
        "totalTests": total_tests,
        "averageScore": average_score,
        "bestScore": best_score,
        "totalTime": total_time_seconds,
        "subjects": [],
        "recentTests": recent_tests,
        "histogram": histogram,
        "activityHeatmap": [
            {"date": date, "count": count} for date, count in sorted(heatmap.items())
        ],
        "progress": progress,
    }


def build_histogram(tests: List[Test], max_points_value: int) -> Dict[str, object]:
    bin_size = 5
    if max_points_value <= 0:
        return {
            "binSize": bin_size,
            "maxPoints": 0,
            "passingThresholdPoints": 0,
            "bins": [],
        }

    upper_limit = ((max_points_value + bin_size) // bin_size) * bin_size
    bin_counts: Dict[int, Dict[str, int]] = {}

    for test in tests:
        points = test.points_scored or 0
        cap = upper_limit - bin_size
        bucket_start = min((points // bin_size) * bin_size, cap)
        if bucket_start not in bin_counts:
            bin_counts[bucket_start] = {"count": 0, "passCount": 0}
        bin_counts[bucket_start]["count"] += 1

        percent = (test.points_scored / test.max_points) * 100 if test.max_points else 0
        if percent >= 60:
            bin_counts[bucket_start]["passCount"] += 1

    passing_threshold = int((max_points_value * 0.6) + 0.9999)

    bins = []
    for start in range(0, upper_limit, bin_size):
        end = min(start + bin_size - 1, max_points_value)
        info = bin_counts.get(start, {"count": 0, "passCount": 0})
        count = info["count"]
        pass_count = info["passCount"]
        fail_count = max(count - pass_count, 0)
        bins.append(
            {
                "label": f"{start}-{end}",
                "rangeStart": start,
                "rangeEnd": end,
                "count": count,
                "passCount": pass_count,
                "failCount": fail_count,
                "passing": end >= passing_threshold,
            }
        )

    return {
        "binSize": bin_size,
        "maxPoints": max_points_value,
        "passingThresholdPoints": passing_threshold,
        "bins": bins,
    }


def build_recent_tests(tests: List[Test]) -> List[Dict[str, object]]:
    recent = []
    for test in sorted(
        tests,
        key=lambda t: t.finished_at or t.started_at or datetime.min,
        reverse=True,
    )[:5]:
        ended_at = test.finished_at or test.started_at
        score = 0
        if test.max_points:
            score = round((test.points_scored / test.max_points) * 100, 2)
        recent.append(
            {
                "name": f"Test #{test.id}",
                "subject": "Nepoznato",
                "score": score,
                "date": ended_at.strftime("%Y-%m-%d") if ended_at else "",
            }
        )
    return recent


def build_progress_series(tests: List[Test]) -> List[Dict[str, object]]:
    ordered = sorted(
        tests,
        key=lambda t: t.finished_at or t.started_at or datetime.min,
    )
    series = []
    for idx, test in enumerate(ordered, start=1):
        date_value = test.finished_at or test.started_at
        percent = (test.points_scored / test.max_points) * 100 if test.max_points else 0
        series.append(
            {
                "sequence": idx,
                "testId": test.id,
                "date": date_value.isoformat() if date_value else None,
                "pointsScored": test.points_scored or 0,
                "maxPoints": test.max_points or 0,
                "percent": round(percent, 2),
                "passed": percent >= 60,
            }
        )
    return series


