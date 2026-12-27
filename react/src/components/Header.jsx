import { useState } from "react";
import { Button, Container, Nav, Navbar } from "react-bootstrap";
import "./Header.css";

const LINKS = [
  { label: "Home", href: "../../index.html" },
  { label: "Planner", href: "../../planner.html" },
  { label: "Explore", href: "../../explore.html" },
  { label: "Blog", href: "../../blog.html" },
  { label: "About Us", href: "../../about.html" },
  { label: "Contact Us", href: "../../contact.html" }
];

function getUser() {
  try {
    const id = JSON.parse(sessionStorage.getItem("pp-session") || localStorage.getItem("pp-session"));
    const users = JSON.parse(localStorage.getItem("pp-users")) || [];
    return users.find((user) => user.id === id);
  } catch (error) {
    return null;
  }
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const user = getUser();

  return (
    <Navbar
      expand="lg"
      sticky="top"
      className="site-header"
      aria-label="Main navigation"
      expanded={open}
      onToggle={setOpen}
    >
      <Container>
        <Navbar.Brand href="../../index.html" className="site-header__brand">
          <img src="./img/logo.svg" alt="" width="34" height="34" />
          <span>Peak &amp; Path</span>
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="site-menu" aria-expanded={open} />

        <Navbar.Collapse id="site-menu">
          <Nav className="mx-auto">
            {LINKS.map((link) => (
              <Nav.Link
                key={link.label}
                href={link.href}
                active={link.label === "Explore"}
                aria-current={link.label === "Explore" ? "page" : undefined}
              >
                {link.label}
              </Nav.Link>
            ))}
          </Nav>

          <div className="site-header__auth">
            {user ? (
              <Button href="../../profile.html" variant="outline-primary" size="sm">
                {user.name.split(" ")[0]}'s profile
              </Button>
            ) : (
              <>
                <Button href="../../login.html" variant="outline-primary" size="sm">
                  Log In
                </Button>
                <Button href="../../signup.html" variant="warning" size="sm">
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
