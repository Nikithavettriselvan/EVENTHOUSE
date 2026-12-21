# EventHouse

A simple website for college events. No more paper lists or WhatsApp forms.

- Organizers create an event.
- Students register and get a QR ticket.
- At the door, the organizer scans the QR to mark attendance.
- After the event, students download their certificate.

**Try it live:** https://eventhouse-tau.vercel.app
**Demo video:** coming soon

> Note: the backend is on a free plan, so it sleeps when nobody uses it. The first load can take up to a minute. Please wait, it will wake up.

## How it looks

| Home | Events |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Events](docs/screenshots/events.png) |

| Event details | My ticket (QR) |
|---|---|
| ![Event details](docs/screenshots/event-details.png) | ![Ticket](docs/screenshots/ticket.png) |

| Certificate | Verify certificate |
|---|---|
| ![Certificate](docs/screenshots/certificate.png) | ![Verify](docs/screenshots/verify.png) |

## What can you do?

### As a student
- Search and filter events
- Register for an event (and cancel before it starts)
- Show your QR ticket at the venue
- Download your certificate after attending
- Add your profile photo

### As an organizer
- Create, edit and delete events with a poster
- See how many seats are left and who registered
- Scan QR codes to check students in
- Download the attendee list and registered list as Excel
- Download a PDF report of the event

### For anyone
- Check if a certificate is real using its code. Only the name, event, date and organizer are shown.

## Built with

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Python, FastAPI
- **Database:** PostgreSQL
- **Others:** JWT login, Cloudinary for images, ReportLab for PDFs
- **Hosting:** Vercel (frontend), Render (backend), Neon (database)

## How it works

```
Browser (React)  ->  API (FastAPI)  ->  Database (PostgreSQL)
```

## Things I learned while building this

- Two students clicking Register at the same time can book the last seat twice. I fixed it with a database row lock.
- Only the organizer who owns an event can edit it. Every protected route checks this.
- Never trust uploaded files. I check the real file type and limit the size to 2 MB.
- Login is limited to 5 tries per minute to stop password guessing.
- File names are case sensitive on Linux. `Eventcard.jsx` worked on Windows but broke on Vercel.


## Run it on your computer

You need Python 3.12, Node.js and PostgreSQL.

**1. Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Create a file `backend/.env` and fill in your own values:

```
DATABASE_URL=
SECRET_KEY=
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=
FRONTEND_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

**2. Frontend**

```bash
cd frontend
npm install
npm run dev
```

Create a file `frontend/.env`:

```
VITE_API_URL=http://127.0.0.1:8000
```

Then open http://localhost:5173

## About me

I am **Nikitha V**, a B.Tech Information Technology student.
LinkedIn: https://www.linkedin.com/in/nikitha26/

## License

Copyright (c) 2026 Nikitha V. All rights reserved. You can read the code here, but please ask me before reusing it.
