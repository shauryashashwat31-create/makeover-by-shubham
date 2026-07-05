# Makeover by Shubham — Product Requirements

## Original Problem Statement
Production-ready Salon Management Web Application "Makeover by Shubham":
Modern luxury aesthetic (white, beige, gold, black, glassmorphism), fully responsive.
Supabase Auth + Postgres + RLS, React + jsPDF client-side, deployable to Vercel.

## Architecture
- **Frontend**: React 19 (CRA + Craco) + Tailwind + Shadcn UI + Recharts + jsPDF
- **Auth/DB/RLS**: Supabase (URL/anon key in `/app/frontend/.env`)
- **PDF**: client-side jsPDF + jspdf-autotable (elegant monochrome invoice)
- **No custom backend** — pure client + Supabase

## User Personas
1. Admin (Shubham, salon owner) — full access to everything
2. Employee (stylist/technician) — read own dashboard & bills only, enforced by RLS

## Implemented (2026-02-05)
- Login page with luxury split layout, brand identity, and Supabase email/password auth
- Route protection with role-based redirects (admin → /admin, employee → /employee)
- Admin Dashboard: Today / Week / Month / Total revenue cards, bills counts, customer/employee counts, best-selling services, top employees, 14-day revenue line chart (gold palette), recent bills list
- Billing: multi-service invoice, per-service employee assignment, subtotal / discount / GST / total calc, payment method (cash/upi/card/mixed), auto customer upsert, `next_invoice_number` RPC
- Invoice view: elegant on-screen invoice + Print, PDF download (jsPDF), WhatsApp `wa.me` deep link with formatted summary, Native share
- Employees CRUD: create Supabase auth user via ephemeral client (admin stays logged in), profile + employee row insert, edit, activate/deactivate, delete
- Services CRUD: name, category, duration, GST, price, active toggle
- Customers: search by name/phone, per-customer bill history modal, visits + lifetime spend
- Reports: today / week / month / all-time ranges, by-service, by-employee (with commission calc), by-bill breakdown, CSV export for each
- Settings: salon name/address/phone/GST/invoice prefix/logo URL (singleton row)
- Full RLS: employees see only their own bills/items; admin sees everything

## SQL Schema
`/app/SUPABASE_SETUP.sql` — run once in Supabase SQL Editor. Includes:
- Tables: profiles, employees, services, customers, bills, bill_items, settings
- RLS policies + `is_admin()` helper
- Admin profile seed for UID d53c3ae6-b588-4a6e-9c66-11a45c6fdb88
- `next_invoice_number()` RPC and `on_bill_insert` trigger for customer aggregates

## Design Language
- Cormorant Garamond (headings) + Outfit (body) + JetBrains Mono (numbers)
- Warm pearl bg (40 33% 98%), refined gold primary (43 46% 46%), soft ivory borders
- Flat cards, subtle hover lift, generous spacing, tracker eyebrows uppercase

## Backlog / Next Actions (P0 → P2)
- P0: Wire logo upload via Supabase Storage bucket
- P1: Appointment/booking calendar (Shadcn calendar)
- P1: SMS/WhatsApp automated reminders (Twilio) after bill
- P1: Multi-branch support (settings scoped per branch)
- P2: Loyalty program / gift-card module
- P2: Inventory tracking for products/consumables
- P2: Dark theme toggle
