import { useEffect, useState } from "react";
import {
  calculerTotal,
  estQuantiteValide,
  QUANTITE_MAX,
  verifierClient,
  verifierCommande,
} from "../lib/regles";

export default function FormulaireCommande({
  lignes,
  onModifierQuantite,
  onRetirer,
  onEnregistrer,
}) {
  const [message, setMessage] = useState("");
  // Avant le chargement du JavaScript, le navigateur enverrait le nom et le téléphone dans l'URL.
  const [pret, setPret] = useState(false);
  useEffect(() => setPret(true), []);

  function envoyer(event) {
    event.preventDefault();
    const formulaire = event.currentTarget;
    const infos = Object.fromEntries(new FormData(formulaire));

    const erreur =
      verifierClient(infos.nomClient, infos.telephoneClient) ??
      verifierCommande(lignes, infos.dateRetrait, infos.heureRetrait);
    if (erreur) {
      setMessage(erreur);
      return;
    }

    onEnregistrer(infos);
    setMessage("La commande a été ajoutée");
    formulaire.reset();
  }

  return (
    <form onSubmit={envoyer}>
      <div>
        <label htmlFor="nomClient">Nom : </label>
        <input type="text" id="nomClient" name="nomClient" placeholder="Dep" required />
      </div>
      <div>
        <label htmlFor="telephoneClient">Numéro de téléphone : </label>
        <input
          type="tel"
          id="telephoneClient"
          name="telephoneClient"
          placeholder="06 12 34 56 78"
          required
        />
      </div>
      <div>
        <label htmlFor="dateRetrait">Date de retrait : </label>
        <input type="date" id="dateRetrait" name="dateRetrait" required />
      </div>
      <div>
        <label htmlFor="heureRetrait">Heure de retrait : </label>
        <input type="time" id="heureRetrait" name="heureRetrait" required />
      </div>
      <div>
        <label htmlFor="remarque">Remarque : </label>
        <textarea id="remarque" name="remarque" />
      </div>
      <fieldset>
        <legend>Règlement :</legend>
        <input type="radio" id="payee" name="reglement" value="payee" required />
        <label htmlFor="payee">Payée</label>
        <input type="radio" id="a-payer" name="reglement" value="a-payer" />
        <label htmlFor="a-payer">À payer au retrait</label>
      </fieldset>
      <ul>
        {lignes.map((ligne) => (
          <li key={ligne.nomProduit}>
            {ligne.nomProduit}{" "}
            <button
              type="button"
              aria-label={`Diminuer la quantité de ${ligne.nomProduit}`}
              disabled={ligne.quantite < 2}
              onClick={() => onModifierQuantite(ligne.nomProduit, ligne.quantite - 1)}
            >
              −
            </button>
            <input
              type="number"
              min="1"
              max={QUANTITE_MAX}
              step="1"
              required
              aria-label={`Quantité de ${ligne.nomProduit}`}
              aria-invalid={!estQuantiteValide(ligne.quantite)}
              value={ligne.quantite}
              onChange={({ target }) =>
                onModifierQuantite(
                  ligne.nomProduit,
                  target.value === "" ? "" : Number(target.value),
                )
              }
            />
            <button
              type="button"
              aria-label={`Augmenter la quantité de ${ligne.nomProduit}`}
              disabled={ligne.quantite >= QUANTITE_MAX}
              onClick={() => onModifierQuantite(ligne.nomProduit, Number(ligne.quantite) + 1)}
            >
              +
            </button>{" "}
            {estQuantiteValide(ligne.quantite) && `${calculerTotal([ligne]).toFixed(2)}€`}
            {/* Toujours présent : un lecteur d'écran n'annonce que les changements d'une zone existante. */}
            <span role="status">
              {!estQuantiteValide(ligne.quantite) &&
                `Quantité invalide : entrez un nombre entier de 1 à ${QUANTITE_MAX}`}
            </span>{" "}
            <button
              type="button"
              aria-label={`Retirer ${ligne.nomProduit}`}
              onClick={() => onRetirer(ligne.nomProduit)}
            >
              Retirer
            </button>
          </li>
        ))}
      </ul>
      <p>
        Total :{" "}
        {lignes.every((ligne) => estQuantiteValide(ligne.quantite))
          ? `${calculerTotal(lignes).toFixed(2)}€`
          : "corrigez les quantités invalides pour l'afficher"}
      </p>
      <p role="status">{message}</p>
      {/* Efface l'ancien message même si le navigateur bloque l'envoi. */}
      {/* autoComplete : sinon, Firefox réactive le bouton au rechargement avant que l'appli soit prête. */}
      <button type="submit" disabled={!pret} autoComplete="off" onClick={() => setMessage("")}>
        Enregistrer la commande
      </button>
    </form>
  );
}
