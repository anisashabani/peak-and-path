// Komponenti kryesor: Layout me faqen Explore brenda.
import Layout from "./components/Layout.jsx";
import TrailsPage from "./pages/TrailsPage.jsx";
import trails from "./data/trails.js";

export default function App() {
  return (
    <Layout>
      <TrailsPage trails={trails} />
    </Layout>
  );
}
