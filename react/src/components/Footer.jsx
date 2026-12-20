// Fundi i faqes: Row dhe Col nga React-Bootstrap,
// me të njëjtat linqe si footer-i i faqes kryesore.
import { Col, Container, Row } from "react-bootstrap";
import "./Footer.css";

// Tri grupet e linqeve. Secili grup bëhet një kolonë.
const GROUPS = [
  {
    title: "Explore",
    links: [
      { label: "All trails", href: "../../explore.html" },
      { label: "Easy trails", href: "../../explore.html?difficulty=easy" },
      { label: "Rugova", href: "../../explore.html?region=Rugova" }
    ]
  },
  {
    title: "Plan",
    links: [
      { label: "Adventure Planner", href: "../../planner.html" },
      { label: "Guides and stories", href: "../../blog.html" },
      { label: "Mountain safety", href: "../../about.html#safety" }
    ]
  },
  {
    title: "Peak and Path",
    links: [
      { label: "About Us", href: "../../about.html" },
      { label: "Contact Us", href: "../../contact.html" },
      { label: "Map data © OpenStreetMap", href: "https://www.openstreetmap.org/copyright" }
    ]
  }
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <Container>
        <Row className="g-4 site-footer__grid">
          <Col xs={12} lg={6}>
            <a className="site-footer__brand" href="../../index.html">
              <img src="./img/logo-light.svg" alt="" width="34" height="34" />
              <span>Peak and Path</span>
            </a>
            <p className="mt-3">
              Find your trail. Follow your path. Discover your next adventure in the mountains of Kosovo.
            </p>
          </Col>

          {GROUPS.map((group) => (
            <Col key={group.title} xs={12} sm={4} lg={2}>
              <nav aria-label={group.title}>
                <h2>{group.title}</h2>
                <ul>
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Col>
          ))}
        </Row>

        <Row className="site-footer__bottom">
          <Col xs={12} md={6}>
            <p>© {year} Peak and Path · Student project, University of Prishtina, FIEK</p>
          </Col>
          <Col xs={12} md={6} className="text-md-end">
            <p>Trail information is for planning only. Always check the weather before you go.</p>
          </Col>
        </Row>
      </Container>
    </footer>
  );
}
