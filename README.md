# EZE EVENTS & DECOR — Online Event Decoration & Celebration Booking Platform

**Business Base:** Berhampur, Odisha, India  
**Service Area:** Across Odisha and Kolkata (subject to availability confirmation)  
**Currency:** Indian Rupees (₹ / INR)  
**Contact:** +91 9674582780 | **WhatsApp:** +91 919674582780

## Highlights Implemented

- **Premium Indian Celebration Storefront**: Coordinated pink, lavender, purple, peach, coral, warm marigold orange, ivory, and charcoal palette with Fraunces + Plus Jakarta Sans typography and bespoke Indian celebration photography.
- **Complete 26-Section Homepage**: Announcement bar, sticky header with live search & occasion-grouped mega-menu, **Automatic Hero Banner Slider**, **Dedicated Automatic Vertical Scrolling Image Columns** (separate multi-column opposite-direction editorial gallery with hover pause & reduced-motion accessibility), all occasion/category showcases, custom enquiry form, honest Supabase-backed verified customer stories (zero fake reviews), celebration gallery, Odisha & Kolkata PIN availability checker, About, Contact, Footer, and Floating WhatsApp quick menu.
- **Exact 20-Category & Subcategory Catalogue**: All 20 main categories and all listed subcategories preserved verbatim with composite `(category_slug, subcategory_slug)` matching (no generic keyword matching) plus legacy Supabase slug compatibility (`cars-theme` stays under Birthday Balloon Decoration → Car Theme Decoration).
- **Honest INR Pricing**: `₹0` or unset prices strictly display **"Price on enquiry"** (never `₹0`). No fabricated inventory prices or fake reviews.
- **Real Supabase Auth, Bookings, Payments, Admin & Vendor Portals**:
  - Real Supabase Authentication (Register, Login, Logout, Forgot Password, Reset Password) with RLS-protected customer, vendor, and admin roles.
  - Full 17-step booking & checkout flow (default city Berhampur, Indian mobile & 6-digit PIN validation, duplicate-submission prevention, unique `EZE-YYYYMMDD-XXXX` references).
  - Full Online / UPI payment (via server-side Supabase Edge Functions `create-payment-order` & `verify-payment`) or Cash on Delivery / Pay at Event — **no compulsory 30% advance**, and payments are never marked Paid merely on selection.
  - 9-tab Admin Dashboard (Dashboard, Bookings, Products with main+subcategory dropdown & safe legacy subcategory queue, Categories with 20-category sync, Customers, Vendors, Payments, Reports, Settings).
  - Dedicated Vendor Portal showing only authorised assigned bookings.

## Setup & Deployment

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
3. **Run Supabase Schema & RLS**:
   Open your Supabase SQL Editor and execute [`supabase/schema.sql`](./supabase/schema.sql).
   To promote your account to Admin, run:
   ```sql
   update public.profiles set role = 'admin' where email = 'your-admin@email.com';
   ```
4. **Optional Edge Functions** (for live Razorpay payment verification & vendor invites):
   Deploy `supabase/functions/create-payment-order`, `supabase/functions/verify-payment`, and `supabase/functions/invite-vendor`, setting `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Supabase Secrets.
5. **Run locally or build for Netlify**:
   ```bash
   npm run dev
   npm run build
   ```
   Build output is `dist/` with SPA redirects configured in `netlify.toml` and `public/_redirects`.
