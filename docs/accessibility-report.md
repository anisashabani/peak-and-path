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
| Home | No problems on phone and tablet, see notes |
| Explore | OK |
| Trail | Fixed: missing main heading when the trail is not found |
| Planner | OK |
| About | OK |
| Blog | OK |
| Post | Fixed: missing main heading when the article is not found |
| Contact | OK |
| Log In | OK |
| Sign Up | OK |
| Profile | OK |
| React page | OK |

## Notes

- On Home, some map markers overlap when the map is zoomed out. They separate when you zoom in, and the same trails are also listed on Explore.
- When you are logged in, axe reports the profile link in the header because the initials are not part of its label. The initials are decorative and hidden from screen readers, so we left it as it is.
- The checks were automated. No screen reader was used.
