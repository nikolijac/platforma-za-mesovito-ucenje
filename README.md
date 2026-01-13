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

## Snimci ekrana

### Početna stranica
Početna stranica platforme sa dashboard pregledom.
<img width="800" height="auto" alt="Početna stranica platforme" src="https://github.com/user-attachments/assets/f8cffd6a-af80-4147-bc74-a05f4dbd850c" />

### Tok testiranja (za studente)

**Pokretanje novog testa**  
Pokretanje novog testa od strane učenika.  
<img width="800" height="auto" alt="Pokretanje novog testa" src="https://github.com/user-attachments/assets/36f67cf1-7e23-4ab7-95ac-db344d55b93f" />

**Pitanje višestrukog izbora**  
Test sa pitanjem višestrukog izbora.  
<img width="800" height="auto" alt="Pitanje višestrukog izbora" src="https://github.com/user-attachments/assets/b9144c51-316b-4818-b5ab-2b021c5d2bdf" />

**Pitanje otvorenog tipa**  
Otvoreno pitanje sa AI ocenjivanjem.  
<img width="800" height="auto" alt="Pitanje otvorenog tipa" src="https://github.com/user-attachments/assets/2ff18b18-96e7-422d-982d-4e2a9d1abca5" />

**Rezultati testa**  
Prikaz rezultata završenog testa sa poenima.  
<img width="800" height="auto" alt="Rezultati testa" src="https://github.com/user-attachments/assets/d193500a-ea22-429e-932f-6d5e7a76b6df" />

### Statistika i analitika
**Statistika i analitički pregled rezultata**  
Agregirane metrike uspešnosti po korisniku.  
<img width="800" height="auto" alt="Statistika rezultata" src="https://github.com/user-attachments/assets/6f31eb17-098d-4d0b-b5c3-3fc4fc1deac3" />

### Paneli za nastavnike i administratore

**Profesorski panel**  
Nastavnički panel za upravljanje pitanjima.  
<img width="800" height="auto" alt="Profesorski panel" src="https://github.com/user-attachments/assets/eb2c4726-1e38-4ed8-86df-f95907486e5a" />

**Admin panel**  
Administrativni panel za upravljanje korisnicima.  
<img width="800" height="auto" alt="Admin panel" src="https://github.com/user-attachments/assets/afa55908-c06f-4b88-84c7-98e7be38c368" />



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
