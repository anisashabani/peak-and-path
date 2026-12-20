// Struktura e përbashkët e faqes: Skip to content, Header, përmbajtja dhe Footer.
// Çka vendoset brenda <Layout>...</Layout> vjen këtu si children.
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import "./Layout.css";

export default function Layout({ children }) {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
