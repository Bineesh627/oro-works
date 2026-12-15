# Project overview

**ORO WORKS** is a creative digital agency in Cochin, Kerala ("Think Original. Create Impact."). This repository is its portfolio website: a public site that showcases work and collects enquiries, and a private admin dashboard for managing content.

## What visitors get
- Homepage with a 3D infinity hero (static SVG fallback on weak devices and for reduced motion), services, process, featured work and a contact call to action.
- `/work`: filterable portfolio and a detail page per project (overview, challenge, solution, deliverables, gallery with lightbox).
- `/contact`: enquiry form saved to the database.
- SEO basics: sitemap, robots, canonical and social metadata, Organization structured data.

## What the administrator gets
Sign-in, project/category/media/enquiry management, publish/draft control, image upload with alt text, and an unused-file cleaner. See [`ADMIN_GUIDE.md`](../guides/ADMIN_GUIDE.md).

## Content rules
Only verified company information is used (name, tagline, email, phone, location). There are no invented clients, testimonials, statistics or awards. Placeholder projects exist only behind `ENABLE_DEMO_DATA=true` in development and are labelled.

## Open items for the client
- Confirm the WhatsApp/phone country code (+91 assumed).
- Provide social profile links (none are shown today) and an official logo (a text wordmark with an infinity glyph is used).
- Review the service descriptions, which were drafted during development.
- Add real projects through the admin dashboard.

## Documentation map
[`GETTING_STARTED.md`](../GETTING_STARTED.md) (start), [`ENVIRONMENT_SETUP.md`](../setup/ENVIRONMENT_SETUP.md), [`DATABASE_SCHEMA.md`](../setup/DATABASE_SCHEMA.md), [`ARCHITECTURE.md`](ARCHITECTURE.md), [`API_DOCUMENTATION.md`](../reference/API_DOCUMENTATION.md), [`ADMIN_GUIDE.md`](../guides/ADMIN_GUIDE.md), [`DEPLOYMENT_GUIDE.md`](../guides/DEPLOYMENT_GUIDE.md), [`CHANGELOG.md`](../CHANGELOG.md).
