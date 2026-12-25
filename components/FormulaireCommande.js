import { useState } from "react";
import { verifierCommande } from "../lib/regles";

export default function FormulaireCommande({ lignes, onEnregistrer }) {
  const [message, setMessage] = useState("");

  function envoyer(event) {
    event.preventDefault();
    const formulaire = event.currentTarget;
    const infos = Object.fromEntries(new FormData(formulaire));

    const erreur = verifierCommande(lignes, infos.dateRetrait, infos.heureRetrait);
    if (erreur) {
      setMessage(erreur);
      return;
    }

    onEnregistrer(infos);
    setMessage("Votre commande a bien été enregistrée");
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
          placeholder="1234567890"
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
            {ligne.nomProduit} x{ligne.quantite} :{" "}
            {(ligne.prixUnitaire * ligne.quantite).toFixed(2)}€
          </li>
        ))}
      </ul>
      <p role="status">{message}</p>
      <button type="submit">Enregistrer la commande</button>
    </form>
  );
}
