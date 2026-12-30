# Customer 360 administration

The Customers panel is a read-only overview for administrators. It combines registered customer profiles with historical guest activity matched by normalized email address.

## Dashboard measures

- **Orders:** all matching orders, including guest orders that use the customer's email address.
- **Active orders:** pending, confirmed or processing orders.
- **Paid EUR value:** the sum of orders marked paid whose accounting currency is EUR. NGN totals are intentionally excluded rather than converted using an unstated exchange rate.
- **Appointments:** appointments linked by customer ID or matching email address.
- **Open enquiries:** contact messages with status new or read.

The detailed customer history view continues to show individual orders, appointments and website enquiries. Individual order currency is displayed on the order record; the dashboard does not aggregate different currencies into a single amount.

## Privacy and permissions

Both customer list and history endpoints require an authenticated administrator session. This feature does not add customer mutation, payment, refund, marketing or export actions.
