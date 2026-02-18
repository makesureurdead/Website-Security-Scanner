# Website Security Scanner

A full-stack web application that performs automated security checks on websites. Submit a URL, and the app analyzes SSL/TLS configuration, HTTP headers, open ports, and more, then generates detailed reports with scores and recommendations.

## Features

- 🔒 **Security Analysis** - Automated checks for SSL/TLS, HTTP headers, port scanning
- 📊 **Detailed Reports** - View scan results with scores, findings, and recommendations
- 📄 **PDF Export** - Download comprehensive PDF reports
- 📜 **Scan History** - Browse and review past scans
- 🎨 **Modern UI** - Built with React, Tailwind CSS, and shadcn/ui components
- 🌙 **Dark Mode** - Light and dark theme support

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui
- **Backend:** Express 5, Node.js, TypeScript
- **Database:** PostgreSQL with Drizzle ORM
- **State Management:** TanStack React Query
- **Routing:** Wouter

## Prerequisites

- Node.js (v20 or higher)
- PostgreSQL database (local or cloud like Neon, Supabase)
- npm or yarn

## Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd Web-Security-Scan
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your database connection string:
   ```env
   DATABASE_URL=postgresql://username:password@host:port/database?sslmode=require
   PORT=5000
   NODE_ENV=development
   ```

4. **Set up the database**
   
   Initialize the database schema:
   ```bash
   npm run db:push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:5000`

## Available Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run check` - Type check TypeScript files
- `npm run db:push` - Push database schema changes

## Project Structure

```
├── client/          # React frontend application
├── server/          # Express backend API
├── shared/          # Shared types and schemas
├── migrations/      # Database migrations
└── script/          # Build tooling
```

## API Endpoints

- `GET /api/scans` - List recent scans
- `GET /api/scans/:id` - Get scan details
- `POST /api/scans` - Create and run a new scan
- `GET /api/scans/:id/report.pdf` - Download PDF report

## Database Schema

- **scans** - Scan records with target URLs and timestamps
- **scan_checks** - Individual security check results
- **scan_findings** - Security findings with severity levels

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT
