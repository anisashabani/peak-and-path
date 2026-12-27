# Accessibility report

Date: 26 December 2026. Browser: Microsoft Edge. Tools: axe-core and Lighthouse.

## What was checked

All 11 pages and the React page, at 375, 768 and 1280 px:

- contrast, labels, alt text and heading order
- moving through each page with the Tab key and visible focus
- the mobile menu, contact tabs, photo gallery and forms

## Results

| Page | Result |
| --- | --- |
| Home | Fixed in #143: low contrast in the sentence under the title |
| Explore | OK |
| Trail | Fixed: missing main heading when the trail is not found |
| Planner | OK |
| About | OK |
| Blog | OK |
| Post | Fixed: missing main heading when the article is not found |
| Contact | OK |
| Log In | Fixed in #143: low contrast over the drawing on phone and tablet |
| Sign Up | Fixed in #143: low contrast over the drawing on phone and tablet |
| Profile | OK |
| React page | OK |

## Notes

- The tools do not measure text that stands over a drawing, so we checked those places by hand. White text on the light green of Log In and Sign Up had about 2.6:1, and the sentence on Home went down to 2.5:1. After the fix both are above 4.5:1.
- On Home, some map markers overlap when the map is zoomed out. They separate when you zoom in, and the same trails are also listed on Explore.
- When you are logged in, axe reports the profile link in the header because the initials are not part of its label. The initials are decorative and hidden from screen readers, so we left it as it is.
- Apart from the contrast over drawings, the checks were automated. No screen reader was used.
