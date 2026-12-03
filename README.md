<<<<<<< HEAD
# Skambordix Skate Shop

The storefront is static HTML, CSS, and JavaScript. Firebase Authentication manages accounts, and Cloud Firestore stores customer profiles, admin-added products, and orders. GitHub Pages can host the site files; it is not the database.

## Firebase setup

1. The client configuration in `js/firebase.js` points to the `Skate` Firebase project (`skate-dc67d`, web app `Skatw`). The configuration was copied from that project's registered web app.
2. In Firebase Authentication, enable the Email/Password sign-in provider.
3. In Authentication settings, authorize your development host (such as `localhost`) and your GitHub Pages host (`<username>.github.io`).
4. Create a Cloud Firestore database.
5. Firestore access rules are in `firestore.rules`. They restrict customer orders and profiles to their owner; only the verified `order@intern7zsa.net` account can access store-wide data or change products and order status.
6. Serve the project over HTTP/HTTPS (not `file://`). Register and verify `order@intern7zsa.net`, then sign out and sign in again to activate administrator access.

The starter catalog, including the distinct product images bundled in `img/`, is listed in `js/shop.js`. Identical copies of the same uploaded image are listed once; decorative and lifestyle images are not treated as products. Starter prices remain placeholders and should be updated in the admin dashboard. Products added from the admin dashboard and all orders are stored in Firestore and shared across visitors. Cart contents remain local to the visitor's browser.

## Order confirmation emails

Order emails use EmailJS from the checkout page. The free EmailJS plan currently advertises 200 requests per month and says no credit card is required. This is a browser-based, low-volume solution; it is less protected from abuse than a server-side mail service. Checkout only displays “sent” after EmailJS returns success. The customer recipient is the editable email entered at checkout; the connected EmailJS service controls the sender. A second order notification is sent to the store mailbox configured as `adminEmail` in `js/email-config.js`.

The current EmailJS configuration uses the GoDaddy Workspace SMTP service (`service_a9hs0kc`) and the `Order Confirmation` template (`template_h70gx9j`). The template is set to send as `skambordix@intern7zsa.online`; store order notifications go to the `adminEmail` in `js/email-config.js`. Delivery has not yet been verified with a live order.

The EmailJS public key, service ID, and template ID are browser-side identifiers. Do not put mailbox passwords, SMTP credentials, OAuth tokens, or EmailJS private keys in the source files. Restrict the EmailJS account to the store's allowed website origins if that option is available. Do not use the public-key approach for high-volume or sensitive transactional mail. Reload checkout and place a test order to verify delivery; check the EmailJS dashboard and recipient spam folders if it fails.

Firebase order storage remains separate from email delivery. Firebase's Trigger Email extension is not used because installing it requires a billing-enabled Firebase project.

## Payments

Cash on Delivery is enabled. GCash/PayMongo is intentionally unavailable: a static browser app cannot securely verify payment or protect a payment secret. Do not mark online payments paid from client-side code; connect a trusted payment backend before enabling it.
=======
# Skate
>>>>>>> 36b792c1c9b5cc19790ee320bdaaa205617ecb2d
