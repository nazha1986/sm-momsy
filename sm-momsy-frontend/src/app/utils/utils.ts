import { LocationResponse } from "../clients/sm";

export class Utils {

    /**
         * Trova il Location ID corrispondente al Location Code fornito.
         * Restituisce il primo ID trovato o una stringa vuota se nessun codice corrisponde.
         * @param code Il Location Code da cercare.
         * @param locations L'array di oggetti LocationResponse in cui cercare.
         * @returns Il Location ID corrispondente o una stringa vuota.
         */
    static locationIdFromCode(code: string, locations: LocationResponse[]): string {
        const foundLocation = locations.find(location => location.code === code);
        // Restituisce l'ID se trovato, altrimenti una stringa vuota.
        return foundLocation?.id ?? '';
    }

    // -------------------------------------------------------------------------

    /**
     * Trova un array di Location ID corrispondenti all'array di Location Codes fornito.
     * Ogni Location ID trovato viene incluso nel risultato; i codici non corrispondenti vengono semplicemente ignorati.
     * @param codes L'array di Location Codes da cercare.
     * @param locations L'array di oggetti LocationResponse in cui cercare.
     * @returns Un array contenente tutti i Location ID trovati.
     */
    static locationIdsFromCodes(codes: string[], locations: LocationResponse[]): string[] {
        // Mappa l'array di codici
        const ids = codes.map(code => {
            // Trova l'oggetto location corrispondente
            const foundLocation = locations.find(location => location.code === code);
            // Restituisce l'ID se presente e definito, altrimenti undefined
            return foundLocation?.id;
        })
            // Filtra per rimuovere tutti i valori nulli o indefiniti (nel caso in cui un codice non sia stato trovato
            // o l'ID non sia definito, e lo converte in stringa, assicurando che l'array di ritorno contenga solo stringhe valide
            .filter((id): id is string => !!id);

        return ids;
    }
}