# FlyPool — brand and interest-launch campaign

Four graphic-first concepts, each delivered as a high-quality JPEG and editable SVG in three sizes:

- Square: 1080 × 1080 (feed)
- Story: 1080 × 1920 (Stories/Reels placements)
- Landscape: 1200 × 630 (link preview / landscape placement)

Open `index.html` to view the full campaign and silent logo reveal. `captions.md` provides example captions and campaign destinations. The CTA artwork is not a clickable control; use the matching ad platform's destination-URL field. The brand colours are deep evergreen #10353C, mint #BDF5C8, light #EAF3E7 and dark green #167557. Typography: Inter.

The logo reveal is a 4-second, 1080 × 1080, silent H.264 MP4. The website uses the lightweight animated SVG, with a reduced-motion alternative. Static brand and favicon files are in `../web/public/brand/` and `../web/public/`. No aircraft photograph or actual aircraft listing is used. Graphic routes are symbolic.

## Website
Set `FLYPOOL_PUBLIC_URL` to the actual final HTTPS URL (including any project subpath) in the Vite build environment. Production builds then add canonical and absolute Open Graph/Twitter image URLs. Without that value, the local preview uses relative image paths; do not publish or advertise until a real public URL is set. Social crawlers must be able to retrieve the page and JPEG without authentication. Verify previews on each social platform after deploying.

## Reproduce
From the marketing folder, install the Node package `sharp` locally and ensure Inter and FFmpeg are installed. Run `node render-campaign.cjs` and `node render-logo.cjs`. Copy `ads/flypool-launch-landscape.jpg` into `../web/public/social/flypool-social.jpg` and rebuild the web app. The renderer uses static SVG artwork, no external image or browser.

All content is for interest registration only, not flights, service guarantees, bookings, fares or verified aircraft. Do not activate paid advertising until the landing page, data protection information, opt-ins, domain, and operational positioning are approved.
