import json
import logging
from typing import Tuple, Optional
from langchain_core.messages import HumanMessage, SystemMessage
from app.core.llm import GPTLLMDep

logger = logging.getLogger(__name__)

async def grade_open_answer(
    question_text: str, 
    correct_answer: Optional[str], 
    student_answer: str,
    llm: GPTLLMDep
) -> Tuple[int, str]:
    """
    Grade a student's open answer using LLM.
    
    Returns:
        Tuple[int, str]: (score 0-5, feedback)
    """
    
    system_prompt = """
    Ti si asistent koji ocenjuje kratke odgovore iz programiranja za vezbanje prijemnog ispita za smer informatika. 
    Daj poštenu ocenu od 0 do 5, ali nemoj previše da se obazireš na sintaksu (npr ako je logika skroz tačna a sintaksa loša, daj 3-4 poena). 
    Ukratko objasni zasto. Odgovaraj na srpskom, na latinici. Pricaj u pasivu. 
    Budi direktan, koncizan i bez dodatnih ,,filler words''. 
    Odgovor treba da ti sadrzi maksimalno 30 reci. 
    Vrati ISKLJUCIVO strogi JSON: {"score": <0-5 int>, "feedback": "..."}"""

    user_content = f"""Pitanje: "{question_text}"
Referentni odgovor nastavnika (opciono): "{correct_answer or ""}"
Ucenikov odgovor: "{student_answer}"
Skala ocenjivanja:
- 5: potpuno tacno i kompletno
- 3-4: uglavnom tacno, manji propusti
- 1-2: delimicno razumevanje
- 0: netacno, nevezano ili prazno"""

    try:
        messages = [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_content)
        ]
        
        response = await llm.ainvoke(messages)
        response_text = response.content.strip()
        
        # Parse JSON response
        try:
            result = json.loads(response_text)
            score = result.get("score", 0)
            feedback = result.get("feedback", "No feedback provided")
            
            # Clamp score to 0-5 range
            score = max(0, min(5, int(score)))
            
            return score, feedback
            
        except (json.JSONDecodeError, ValueError, TypeError) as e:
            logger.error(f"Failed to parse LLM response: {e}, response: {response_text}")
            return 0, "Greška u ocenjivanju - pokušajte ponovo"
                      
    except Exception as e:
        logger.error(f"LLM grading failed: {e}")
        return 0, "Greška u ocenjivanju - pokušajte ponovo"
        
