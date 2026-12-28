// Ordre à garder : chaque feuille s'appuie sur les précédentes.
import "../styles/css/polices.css";
import "../styles/css/tokens.css";
import "../styles/css/composants.css";
import "../styles/css/ecrans.css";
import "../styles/css/integration.css";

export const metadata = { title: "Le Carnet" };

export default function Layout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
