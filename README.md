This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## summary of project 
The Problem: Logistics companies struggle with manual spreadsheets and logbooks, which leads to scheduling conflicts, missed maintenance, expired licenses, and poor financial tracking.
The Solution: Build TransitOps, a centralized, automated web platform to digitize the entire transport lifecycle.  
Key Modules to Build:Role-Based Access (RBAC): Secure logins with distinct views for Fleet Managers, Drivers, Safety Officers, and Financial Analysts.  
Core Registries: Systems to manage Vehicles (tracking load capacity, acquisition cost, status) and Drivers (tracking license expiry, safety scores, status).  
Smart Trip Dispatching: A trip creation workflow that enforces strict validations, such as ensuring cargo weight does not exceed capacity and that drivers have valid licenses.  
Automated State Management: The core logic of the app where statuses update automatically (e.g., dispatching a trip sets both vehicle and driver to "On Trip"; opening a maintenance record sets the vehicle to "In Shop" and hides it from dispatch).  
Financial & Expense Tracking: Forms to log fuel and maintenance costs, which automatically feed into a dashboard to display Operational Costs, Fleet Utilization, and Vehicle ROI.  
The Ultimate Goal: Deliver a responsive, bug-free web application within the 8-hour window that enforces these mandatory business rules and provides real-time KPI visibility. 