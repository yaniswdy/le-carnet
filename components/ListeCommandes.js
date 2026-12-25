export default function ListeCommandes({ commandes, onChangerStatut }) {
  function refuser(numero) {
    const raison = prompt("Raison du refus");
    if (raison !== null) {
      onChangerStatut(numero, "refusee", raison);
    }
  }

  return (
    <section>
      <h3>Commandes :</h3>
      <ul>
        {commandes.map((commande) => (
          <li key={commande.numero}>
            {commande.numero} - {commande.nomClient} - {commande.dateRetrait} à{" "}
            {commande.heureRetrait} - {commande.total.toFixed(2)}€ -{" "}
            {commande.reglement === "payee" ? "Payée" : "À payer"} - {commande.statut}
            {commande.messagePatissier && ` - ${commande.messagePatissier}`}
            {commande.statut === "recue" && (
              <>
                {" "}
                <button onClick={() => onChangerStatut(commande.numero, "acceptee")}>
                  Accepter
                </button>
                <button onClick={() => refuser(commande.numero)}>Refuser</button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
