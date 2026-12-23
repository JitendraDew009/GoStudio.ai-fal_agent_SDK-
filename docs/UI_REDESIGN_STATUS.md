# UI Redesign Status

## Completed

- Centralized dark and light semantic design tokens
- Locally hosted Geist typography
- Hydration-safe theme and sidebar preferences
- Premium creative editor shell
- Collapsible desktop navigation
- Dark product upload empty state
- Responsive canvas and assistant grid
- Canvas zoom controls and dotted workspace
- Mobile Studio, Chat and Projects navigation
- Redesigned login screen
- Premium prompt composer
- Mock/live generation disclosure refinements
- Reduced-motion support and accessible focus styles
- Desktop browser smoke check completed at 1440 x 900
- Mobile browser smoke check completed at 390 x 844
- Mock generation workflow completed without paid API calls
- No horizontal document overflow in tested desktop/mobile renders
- Public welcome page redesigned with responsive workflow and examples
- Split-screen sign-in redesigned with accessible password visibility
- No registration or password-recovery functionality was introduced
- Native before-and-after comparison slider on desktop
- Accessible fullscreen canvas control
- Accessible custom project deletion confirmation
- Editable preserve-product controls in the creative brief
- Character-limit feedback in the prompt composer
- Studio, Chat and Projects mobile navigation verified
- Welcome and sign-in checked at 320, 375, 390, 430, 768, 1024, 1366, 1440 and 1920 px
- Dark/light theme switching verified without horizontal overflow
- Welcome, sign-in and profile setup adapt to short desktop windows. Narrow screens retain vertical scrolling.

## Verification

- TypeScript and ESLint pass
- Production build passes
- Desktop and mobile browser smoke checks completed
- No paid generation calls performed
- Maximized Edge measured 1528 × 732 CSS pixels at DPR 1.25. All three public views fit there and at 1024 × 576 and 1020 × 488. The 390 × 844 layout retained access to navigation and controls.

## Visual references

The Creative assistant accepts up to three references in a message. Use the plus button, paste, or drop files. Send a message after adding or removing references to update the next edit. Saved projects keep the submitted references in IndexedDB.

- Images include PNG, JPEG, WebP and SVG up to 12 MB. The browser converts SVG logos and large images to WebP.
- The image editor accepts photos and logos only. Previously saved clips remain available for download in Projects.
- Live chat and approved image edits use the product first, followed by the reference images. Mock mode validates references without performing AI analysis.
- Browser checks covered long prompts, SVG and photo attachments, removal, save and reopen, and Library. Tests verify request ordering, validation and approval. Live provider output was not tested.

## Photo library and canvas

Library stores uploads locally in IndexedDB alongside saved projects. Use photo starts a separate project. In the editor, drag an image into the composer or choose Attach. Sending stays manual. Zoom controls hide after 1.5 seconds of inactivity and return on interaction. Login campaigns rotate every five seconds with pause and manual controls.
