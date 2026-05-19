# Security Specification - Radar Comercial

## Data Invariants
1. **User Profiles**: Every authenticated user must have a profile in the `users` collection where the document ID matches their Firebase Auth UID.
2. **Quote Ownership**: A `Quote` must be associated with a `salespersonId` that matches the creator's UID.
3. **Immutability**: The `createdAt` and `salespersonId` fields of a `Quote` are immutable once set.
4. **Role-Based Access**:
   - Users with role `sales` can only read and manage their own quotes.
   - Users with roles `manager` or `supervisor` can read all quotes.
5. **Data Integrity**: Quotes must contain all required fields (client info, product, value, status, salespersonId).
6. **Self-Profile Only**: Users can only read and write their own profile document.

## The "Dirty Dozen" Payloads (Unauthorized Attempts)

1. **Identity Spoofing (Quote)**: A user tries to create a quote with someone else's `salespersonId`.
2. **Unauthorized Read (Profile)**: User A tries to read User B's profile document.
3. **Unauthorized Write (Profile)**: User A tries to update User B's profile document.
4. **Privilege Escalation (Profile)**: A user tries to change their own role from `sales` to `manager`.
5. **Unauthorized Read (Quote)**: A `sales` user tries to read a quote belonging to another salesperson.
6. **Unauthorized Update (Quote)**: A `sales` user tries to update a quote belonging to another salesperson.
7. **Immutability Breach (Quote)**: A user tries to change the `createdAt` timestamp of an existing quote.
8. **Immutability Breach (Quote)**: A user tries to change the `salespersonId` of an existing quote.
9. **Resource Poisoning (Quote)**: A user tries to inject a 1MB string into the `product` field.
10. **State Shortcutting (Quote)**: A user tries to set the status to an invalid value (not `open`, `closed`, or `lost`).
11. **Shadow Field Injection**: A user tries to add an undocumented `verifiedByAdmin` field to a quote.
12. **Unauthenticated Write**: An unauthenticated user tries to create a quote.

## Red Team Evaluation Plan
- Verify that `isValidQuote()` enforces all schemas.
- Verify that `affectedKeys().hasOnly()` blocks shadow fields.
- Verify that `get()` on user roles works for managers.
