# Nova Catalog MVP

Next.js storefront and admin console in one codebase.

## Current features

- Product catalog (shop view)
- Category URLs and category filtering (`/category/[slug]`)
- Cart and checkout flow
- User account login/signup (Supabase Auth)
- Customer support query form
- Admin panel for products, categories, orders, and queries
- Product edit/delete and richer fields (details + image URL)
- Role-based admin access (`customer`, `manager`, `admin`)
- Admin role assignment UI (admin-only)
- User profile table (`public.user_profiles`) linked to Supabase auth users
- One-click first-admin setup from `/login` (only when no admin exists)
- Supabase-ready data layer with localStorage fallback

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Supabase setup (optional but recommended)

1. Create a Supabase project.
2. In Supabase SQL editor, run [supabase/schema.sql](supabase/schema.sql).
3. Copy [.env.example](.env.example) to `.env.local`.
4. Fill these values from Supabase project settings:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_PRODUCT_IMAGES_BUCKET=product-images
NEXT_PUBLIC_ENABLE_LOCAL_FALLBACK=false
```

5. Restart dev server.

6. Create your first admin role in Supabase SQL editor (replace with your account email):

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where email = 'you@example.com'
on conflict (user_id) do update set role = excluded.role;
```

Without env vars, the app still works using localStorage so you can develop without backend setup.

For production, keep `NEXT_PUBLIC_ENABLE_LOCAL_FALLBACK=false` so database is the source of truth.

## Admin authentication and roles

- Login is shared for everyone at `/login`.
- Accounts with role `manager` or `admin` can access `/admin`.
- Only `admin` can assign roles in the admin panel.
- Role assignment and admin actions use server-side API routes backed by `SUPABASE_SERVICE_ROLE_KEY`.
- If no admin exists yet, sign in and click **Set me as first admin** on `/login`.

## User tables

- Supabase Auth stores the canonical account in `auth.users`.
- App-level user data is stored in `public.user_profiles`.
- Role data is stored in `public.user_roles`.
- New auth users are auto-synced into `user_profiles` and `user_roles` by SQL trigger.

## Easier category/product management

- Products tab supports quick category chips and catalog category filters.
- Categories tab shows product counts and includes **Add product** shortcut per category.
- Product form supports direct image upload to Supabase Storage.

## Product image uploads

- Product images are uploaded from admin panel to Supabase Storage.
- Bucket defaults to `product-images` (configurable via `SUPABASE_PRODUCT_IMAGES_BUCKET`).
- Upload endpoint auto-creates the bucket as public if it does not exist.

## User login

- Visit `/login` for account sign-in/sign-up.
- Header shows `Login` when signed out and `Sign out` when signed in.
- Checkout email is auto-filled from the logged-in account.

## Supabase policy hardening

- Re-run [supabase/schema.sql](supabase/schema.sql) in SQL editor to apply tightened RLS policies.
- Anonymous users can read products and submit orders/queries.
- Anonymous users cannot access admin-only endpoints.

## Public API hardening

- Public order creation now goes through `POST /api/orders` with basic IP rate limiting.
- Public support submissions now go through `POST /api/queries` with basic IP rate limiting.
- Admin and role operations remain server-side and role-checked.

## Deployment steps

1. Create Supabase project and run [supabase/schema.sql](supabase/schema.sql).
2. Configure Auth URL settings:
	- Site URL: your production domain
	- Redirect URLs: include your `/login` URL for prod and localhost
3. Configure Google provider in Supabase Auth with Google OAuth client credentials.
4. Set production environment variables:
	- `NEXT_PUBLIC_SUPABASE_URL`
	- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
	- `SUPABASE_SERVICE_ROLE_KEY`
	- `SUPABASE_PRODUCT_IMAGES_BUCKET`
	- `NEXT_PUBLIC_ENABLE_LOCAL_FALLBACK=false`
5. Deploy the Next.js app (for example, Vercel) and attach env vars.
6. Sign in at `/login`, click `Set me as first admin` if no admin exists.
7. Validate critical flows:
	- Product/category CRUD
	- Role assignment
	- Checkout order submission
	- Contact/support query submission
	- Product image upload

## Important security note

Current SQL policies allow anonymous read/write for MVP speed and testing cost.
Before production launch, add authentication and replace anon write policies with role-based rules.

## Scripts

```bash
npm run dev
npm run lint
npm run build
```
