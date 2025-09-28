# Platforma za pripremu prijemnog iz informatike

## Pregled
Ovaj repozitorijum sadrži kompletnu platformu za pripremu kandidata za prijemni ispit iz informatike na Departmanu za računarske nauke PMF-a u Nišu. Sistem kombinuje backend servis napisan u FastAPI-ju i frontend React aplikaciju, uz PostgreSQL bazu podataka i integraciju sa OpenAI modelom za automatsko ocenjivanje otvorenih pitanja. Pitanja su sa prethodnih prijemnih ispita, izvučena iz zvaničnog informatora Departmana za računarske nauke.

## Tehnologije
- Backend: FastAPI, SQLAlchemy, Pydantic, Alembic, LangChain/OpenAI
- Baza: PostgreSQL 15+
- Autentikacija: JWT (PyJWT)
- Frontend: React 18, Vite, Tailwind CSS
- Ostalo: uvicorn za razvojni server

## Glavne funkcionalnosti
- **Autentikacija** Registracija, prijava i osvežavanje sesije preko JWT tokena, uz proveru ban stanja korisnika.
- **Administratori** Pregled i upravljanje korisnicima, dodela nastavničke role, banovanje korisnika i pitanja, uredničke akcije nad svim pitanjima.
- **Nastavnici** Kreiranje i uređivanje višestrukih i otvorenih pitanja, pregled objavljenih pitanja i izmena sopstvenih naloga.
- **Studenti** Generisanje testova sa 18 pitanja (15 višestrukih + 3 otvorena), kontrola toka polaganja i pregled ostvarenih poena.
- **AI ocenjivanje** Automatsko ocenjivanje pisanih odgovora pozivom OpenAI modela uz konfigurabilne parametre.
- **Statistika** Pregled pojedinačnih rezultata i agregiranih metrika uspešnosti po korisniku.

## Struktura repozitorijuma
- `app/` FastAPI aplikacija (rute, servisi, šeme, modeli)
- `frontend/` React klijent sa komponentama za administratora, nastavnike i studente
- `alembic/` migracije baze i `alembic.ini` konfiguracija
- `requirements.txt` Python zavisnosti, `frontend/package.json` JavaScript zavisnosti

## Preduslovi
- Python 3.12 ili noviji (preporučeno korišćenje virtuelnog okruženja)
- Node.js 20+ i npm
- Pokrenuta PostgreSQL instanca sa pristupom korisnika koji ima CREATE/ALTER privilegije
- OpenAI nalog i važeći API ključ za model koji podržava ocenjivanje
- Git i osnovni CLI alati

## Pokretanje backend-a
1. Kreirajte i aktivirajte virtuelno okruženje: `python -m venv .venv` i `.\.venv\Scripts\activate` (Windows) ili `source .venv/bin/activate` (Linux/macOS).
2. Instalirajte zavisnosti: `pip install -r requirements.txt`.
3. Ažurirajte bazu (videti sekciju u nastavku).
4. Pokrenite servis: `uvicorn app.main:app --reload`.
5. API je dostupan na `http://localhost:8000`, a verzionisane rute na `http://localhost:8000/api/v1`.

## Pokretanje frontend-a
1. Pređite u direktorijum `frontend`.
2. Instalirajte zavisnosti: `npm install`.
3. Pokrenite razvojni server: `npm run dev`.
4. Klijent je podrazumevano dostupan na `http://localhost:5173` i komunicira sa backend-om putem CORS podešavanja iz `.env`.

## Razvoj i testiranje
- API dokumentacija je dostupna preko Swagger UI interfejsa `http://localhost:8000/docs`.
- Za integraciono testiranje koristite kombinaciju realne baze i seed podataka ili kreirajte privremenu bazu.
- Automatski testovi trenutno nisu definisani; preporuka je da se dodaju pytest scenariji za kritične rute (`app/api/routes`).

## Dalji razvoj
- Dodati automatizovane testove za ključne tokove (autentikacija, kreiranje testa, ocenjivanje).
- Uvesti administrativni audit log i eksport rezultata.
- Pripremiti Docker orkestraciju za lakše produkciono okruženje.
