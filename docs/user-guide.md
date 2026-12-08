# User Guide

How to use Transcend day to day. For setup, see the [main README](../README.md).

## Signing in

- Sign in at `/login` with your email or username and password, or with **Log in with 42** (it signs you in to the account that has the same email as your 42 profile).
- There is no open sign-up. You get an account in one of two ways:
  - an administrator creates it and gives you a one-time password, which you must change at your first sign-in;
  - an administrator sends you an **invite link** (single use, valid for 7 days), and you choose your own username and password.
- After signing in you pick a **company workspace** at `/app`. One account can belong to several companies, with a different role in each. You can switch company at any time without signing out.
- Your **profile** (`/profile`) lets you change your display name, password and avatar.

## Roles

What you see in the sidebar depends on your role in the selected company.

| Role | Main work |
| --- | --- |
| Tenant Admin | Everything in their own company, including people, roles, audit trail and API keys |
| Dispatcher | Merchants, parcels, assigning drivers and vehicles |
| Hub Sorter | Moving parcels through pickup and hub sorting |
| Finance | Merchant balances, cash handover, invoices, payouts, audit trail |
| HR Manager | Drivers and their compliance records |
| Fleet Lead | Vehicles and equipment, check-out/check-in, maintenance |
| Driver | Only the parcels assigned to them; recording deliveries |

Platform administrators are separate: they manage companies from `/platform` and do not see a company's business records.

## Parcels

A parcel moves through these steps:

```text
Pickup scheduled → Picked up → In hub (sorted) → Out for delivery → Delivered
                                                        ↓
                                                 Failed attempt → Out for delivery again
                                                        ↓
                                                 Returned to sender
```

1. **Create** a parcel for a merchant with the recipient, address, weight, delivery fee and COD amount. It gets a tracking number (`TRC-…`) with a barcode and QR code.
2. **Pick up** and **sort** it in the hub.
3. **Assign** it to an on-duty driver. It goes out for delivery on that driver's dispatch run for the day, with the vehicle the driver has checked out.
4. The driver **records the delivery** with the recipient's signature and a doorstep photo (a signed delivery note is optional), and enters the cash collected. The cash must match the COD amount exactly.
5. If delivery fails, the driver records a reason (recipient unavailable, address not found, refused, COD not ready). The parcel can then be assigned again or returned to the sender.

Anyone can follow a parcel on the public tracking page, `/track`, with its tracking number.

## Merchants, drivers and fleet

- **Clients / merchants:** merchant accounts with contact details, pickup address and rates. Finance users also see the balance and ledger history, and can record a payout.
- **Drivers:** driver profiles, licence and compliance dates, duty status, and an optional link to a login account.
- **Fleet & assets:** vehicles and equipment. Check an asset out to a driver, check it back in, and log maintenance.

## Money: COD, invoices and payouts

- When a driver delivers a parcel, its COD becomes **pending** for that merchant.
- **Cash handover:** at the end of the day the cashier selects a driver, sees their delivered parcels that are not settled yet, and enters the cash counted. If it matches exactly, the merchant is credited the COD and charged the delivery fee. If not, nothing is saved.
- **Invoices:** create a draft invoice for a merchant's delivery fees over a period, then issue it. Invoices can be exported as CSV.
- **Payouts:** from a merchant's page, pay out what the company owes them. A payout that clears the balance marks their issued invoices as paid.

Every money change is written to the merchant's ledger and cannot be edited afterwards.

## People & access (Tenant Admin)

- **Members:** create accounts, change roles, reset passwords, switch members off and on.
- **Invites:** create and revoke invite links.
- **Roles & permissions:** see what each role can do.
- **Data export:** download the company's records as JSON or CSV.
- **API keys:** create keys for the [Public API](public-api.md), with scopes and a rate limit.

## Contacts

Save colleagues as contacts and see whether they are **Online**, **Offline** or **Suspended**, live. Who you can add depends on your role; for example, dispatchers can add drivers and other dispatchers, and drivers can add dispatchers.

## Audit trail and activity

- **Audit trail:** a read-only log of who changed what, with before and after values.
- **Activity:** counts of active members, visits, changes per module and security events for the last 7, 30 or 90 days. It never names people.

Both pages are for Tenant Admin and Finance.

## Platform administration

Platform administrators use `/platform` to:

- create a company together with its first Tenant Admin;
- edit, suspend and reactivate companies;
- add and remove a company's administrators;
- see company activity, sign-in counts and the platform audit log.

## Languages and live updates

- The app is available in English, Arabic and Thai. Arabic switches the layout to right-to-left.
- Open pages refresh by themselves when someone else changes a record you are looking at.
