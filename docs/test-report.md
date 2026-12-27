# Test report

Date: 26 and 27 December 2026.

| Browser | Status |
| --- | --- |
| Microsoft Edge | Tested |
| Firefox 162 | Tested on 27 December, with the fixes from the table below |
| Google Chrome | Main flows, the React page and the 3 screen sizes checked by hand on 27 December |

## Pages

All 11 pages and the React page were opened at 375, 768 and 1280 px. There were no console errors, no broken images and no sideways scrolling.

The HTML and CSS files have no errors in the Nu Html Checker (vnu), the checker behind the W3C HTML validator. We ran it on our computer, because the online W3C validators were offline on 27 December.

## User flows

| Flow | Result |
| --- | --- |
| Sign up with empty fields and with correct data | OK |
| Log in with a wrong and a correct password, log out | OK |
| Open Profile without logging in | OK, goes to Log In and back |
| Save a favourite and plan the same hike | OK |
| Save a plan, try a date in the past | OK |
| Change the profile name, delete the account | OK |
| Search on Explore, with and without results | OK |
| Open all 12 trails on a phone | OK |
| Send the contact form empty and filled in | OK |
| Open a trail or article that doesn't exist | OK |
| Search on the React page | OK |

## Without internet and with slow internet

- Weather not available: the trail still opens and a message is shown.
- OpenStreetMap not available: Explore shows a message and our own trails still work.
- Slow connection: the trail information appears right away and the weather comes later.

## Lighthouse

| Page | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Home | 96 | 97 | 100 | 100 |
| Explore | 97 | 100 | 100 | 100 |
| Trail | 93 | 100 | 100 | 100 |
| Planner | 99 | 100 | 100 | 100 |
| React page | 95 | 100 | 100 | 100 |

Measured on a local server with the mobile settings.

## Problems found

| Page | Problem | Status |
| --- | --- | --- |
| Trail | The content moved while the page was loading (performance was 64) | Fixed |
| Trail, Post | No main heading when nothing is found | Fixed |
| Home, Log In, Sign Up | Text over the drawings is hard to read | Fixed in #143 |
| Planner | The weather stays on "Loading" after an error | Fixed in #142 |
| Planner | A very early or already passed start time gives no message | Fixed in #142 |
| Planner | Two quick clicks save the plan twice | Fixed in #142 |
| Planner | The form is empty again after going to Log In | Fixed in #149 |
| Planner | On short trails the timeline was not in order of time | Fixed in #149 |
| Profile | The welcome message did not show after Sign Up | Fixed in #149 |
| Profile, Planner | Two plans on the same day were not sorted by start time | Fixed in #149 |
| Explore | A wrong difficulty in the link stopped the page on "Loading" | Fixed in #149 |
| React page | Sort options that OpenStreetMap routes do not have could be chosen | Fixed in #149 |
| React page | The header showed Log In to a logged in user | Fixed in #149 |
| Sign Up, Profile | The name rule is not the same | Fixed in #147 |
| Log In | The header keeps the name after Log out | Fixed in #147 |
| Explore | "Show more routes" is visible when there are no more routes | Fixed in #145 |
| Trail | Sign up from a trail does not return to it | Fixed in #146 |
