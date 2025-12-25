import csv
import psycopg2
from psycopg2 import extras
import traceback

# Configurazione database
DB_CONFIG = {
    'host': 'localhost',
    'database': 'sm-oms',
    'user': 'admin@sm',
    'password': 'admin@sm',
    'port': 5432
}

# Paesi da escludere
EXCLUDED_COUNTRIES = {
    'Vietnam', 'Venezuela', 'U.S. Virgin Islands', 'Uruguay', 'Trinidad and Tobago',
    'Tonga', 'The Bahamas', 'Thailand', 'Tanzania', 'Taiwan', 'Sri Lanka',
    'South Korea', 'Singapore', 'Sint Maarten', 'Sierra Leone', 'Senegal',
    'Philippines', 'Peru', 'Papua New Guinea', 'Nicaragua', 'New Zealand',
    'Mozambique', 'Mexico', 'Malaysia', 'Madagascar', 'Japan', 'Jamaica',
    'Indonesia', 'India', 'Iceland', 'Honduras', 'Haiti', 'Guyana', 'Guinea',
    'Guernsey', 'Guatemala', 'Guadeloupe', 'Greenland', 'Fiji',
    'Federated States of Micronesia', 'Faroe Islands', 'Equatorial Guinea',
    'El Salvador', 'Ecuador', 'Dominican Republic', 'Dominica', 'Curacao',
    'Cuba', 'Costa Rica', 'Cook Islands', 'Congo (Kinshasa)', 'Comoros',
    'Colombia', 'Christmas Island', 'Chile', 'Cayman Islands',
    'Caribbean Netherlands', 'Canada', 'Cameroon', 'Cambodia', 'Cabo Verde',
    'Burma', 'Brunei', 'Brazil', 'British Virgin Islands',
    'British Indian Ocean Territory', 'Bermuda', 'Benin', 'Bosnia and Herzegovina',
    'Belize', 'Barbados', 'Australia', 'Argentina', 'Aruba', 'Antarctica',
    'Angola', 'American Samoa', 'Cote D\'Ivoire'
}

# Mappatura country name -> country code ISO
COUNTRY_CODE_MAP = {
    'United States': 'US',
    'Israel': 'IL',
    'Poland': 'PL',
    'Polska': 'PL',
    'Tanzania': 'TZ',
    'Madagascar': 'MG',
    'Italy': 'IT',
    'Italia': 'IT',
    'France': 'FR',
    'Germany': 'DE',
    'Spain': 'ES',
    'United Kingdom': 'GB',
    'Netherlands': 'NL',
    'Belgium': 'BE',
    'Greece': 'GR',
    'Portugal': 'PT',
    'Turkey': 'TR',
    'Egypt': 'EG',
    'Morocco': 'MA',
    'Tunisia': 'TN',
    'Algeria': 'DZ',
    'Libya': 'LY',
    'Croatia': 'HR',
    'Slovenia': 'SI',
    'Albania': 'AL',
    'Montenegro': 'ME',
    'Cyprus': 'CY',
    'Malta': 'MT',
    'Romania': 'RO',
    'Bulgaria': 'BG',
    'Ukraine': 'UA',
    'Russia': 'RU',
    'Norway': 'NO',
    'Sweden': 'SE',
    'Denmark': 'DK',
    'Finland': 'FI',
    'Estonia': 'EE',
    'Latvia': 'LV',
    'Lithuania': 'LT',
    'Ireland': 'IE',
    'Iceland': 'IS',
    # Aggiungi altri paesi secondo necessità
}

def get_country_code(country_name):
    """
    Converte il nome del paese nel codice ISO a 2 lettere
    """
    if not country_name:
        return None
    
    country_name = country_name.strip()
    
    # Cerca nella mappatura
    if country_name in COUNTRY_CODE_MAP:
        return COUNTRY_CODE_MAP[country_name]
    
    # Se non trovato, prova a generare un codice dalle prime 2 lettere
    return country_name[:2].upper() if len(country_name) >= 2 else country_name.upper()

def parse_coordinate(coord_str):
    """
    Converte coordinate dal formato decimale (già nel nuovo CSV)
    """
    if not coord_str or coord_str == 'U' or coord_str.strip() == '':
        return None
    
    try:
        return float(coord_str)
    except (ValueError, AttributeError) as e:
        print(f"Errore parsing coordinata '{coord_str}': {e}")
        return None

def create_table(conn):
    """
    Crea la tabella 'ports' aggiornata con i campi di regione, paese e created_at.
    """
    with conn.cursor() as cur:
        # DROP della tabella esistente per ricrearla con le nuove dimensioni
        cur.execute("DROP TABLE IF EXISTS ports CASCADE")
        
        cur.execute("""
            CREATE TABLE ports (
                port_number VARCHAR(20) PRIMARY KEY,
                port_name VARCHAR(255) NOT NULL,
                region_number VARCHAR(20),
                region_name VARCHAR(255),        
                country_code VARCHAR(100),
                country_name VARCHAR(255),        
                latitude DECIMAL(10, 6),
                longitude DECIMAL(10, 6),
                -- Aggiunta della colonna created_at
                created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Indici per ricerche veloci
        cur.execute("""
            CREATE INDEX idx_ports_region_number ON ports(region_number)
        """)
        cur.execute("""
            CREATE INDEX idx_ports_country_code ON ports(country_code)
        """)
        cur.execute("""
            CREATE INDEX idx_ports_name ON ports(port_name)
        """)
        cur.execute("""
            CREATE INDEX idx_ports_region_name ON ports(region_name)
        """)
        cur.execute("""
            CREATE INDEX idx_ports_country_name ON ports(country_name)
        """)
        # Aggiunta dell'indice per created_at
        cur.execute("""
            CREATE INDEX idx_ports_created_at ON ports(created_at)
        """)
        
        conn.commit()
        print("Tabella 'ports' creata/aggiornata con successo con colonna created_at!")

def clean_row_keys(row):
    """
    Pulisce gli spazi bianchi (o BOM) dai nomi delle colonne di una riga (dict)
    """
    return {k.strip(): v for k, v in row.items()}

def load_ports_from_csv(csv_file_path):
    """
    Carica i porti dal nuovo formato CSV nella tabella 'ports'.
    """
    conn = None 
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        
        create_table(conn)
        
        ports = []
        skipped = 0
        excluded_by_country = 0
        
        with open(csv_file_path, 'r', encoding='utf-8-sig') as f:
            reader = csv.DictReader(f)
            
            for idx, row in enumerate(reader, start=1):
                # Applica la pulizia delle chiavi ad ogni riga
                row = clean_row_keys(row)
                
                # Estrai dati dal nuovo formato CSV
                port_number = row.get('World Port Index Number')
                port_name = row.get('Main Port Name')
                
                # Parsing del campo Region Name
                region_full = row.get('Region Name', '')
                region_name = None
                region_number = None
                
                if region_full and '--' in region_full:
                    parts = region_full.split('--', 1)
                    region_name = parts[0].strip()
                    region_number = parts[1].strip()
                elif region_full and region_full.strip():
                    region_name = region_full.strip()
                
                # *** MODIFICA: Gestione corretta di country_code e country_name ***
                country_name = row.get('Country Code')  # Il campo contiene il nome completo
                country_code = get_country_code(country_name)  # Convertiamo in codice ISO
                
                latitude = parse_coordinate(row.get('Latitude'))
                longitude = parse_coordinate(row.get('Longitude'))
                
                # Controllo PK minima
                if not port_number or not port_name or port_name.strip() == '':
                    print(f"Riga {idx}: Skipping - port_number='{port_number}', port_name='{port_name}'")
                    skipped += 1
                    continue
                
                # FILTRO: Escludi paesi nella lista
                if country_name and country_name.strip() in EXCLUDED_COUNTRIES:
                    excluded_by_country += 1
                    continue

                # Aggiungi porto alla lista
                ports.append((
                    str(port_number).strip() if port_number else None,
                    port_name.strip() if port_name else None,
                    region_number,
                    region_name,
                    country_code,  # Codice ISO (es: "US", "IL", "PL")
                    country_name.strip() if country_name else None,  # Nome completo
                    latitude,
                    longitude
                    # Non includiamo created_at qui, verrà impostato dal DEFAULT nel DB
                ))
            
            # Inserisci porti
            if ports:
                with conn.cursor() as cur:
                    # Aggiornamento della query INSERT/ON CONFLICT per includere created_at
                    extras.execute_batch(cur, """
                        INSERT INTO ports (port_number, port_name, region_number, region_name,
                                           country_code, country_name, latitude, longitude)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                        ON CONFLICT (port_number) DO UPDATE SET
                            port_name = EXCLUDED.port_name,
                            region_number = EXCLUDED.region_number,
                            region_name = EXCLUDED.region_name,
                            country_code = EXCLUDED.country_code,
                            country_name = EXCLUDED.country_name,
                            latitude = EXCLUDED.latitude,
                            longitude = EXCLUDED.longitude
                            -- created_at viene mantenuto al primo inserimento e non aggiornato in caso di conflitto
                    """, ports)
                
                conn.commit()
                print(f"Inseriti/Aggiornati {len(ports)} porti")
                if skipped > 0:
                    print(f"Righe saltate (dati mancanti): {skipped}")
                if excluded_by_country > 0:
                    print(f"Righe escluse (country filtrato): {excluded_by_country}")
            else:
                print("Nessun porto da inserire.")
        
        print("Caricamento completato con successo!")
        
    except Exception as e:
        if conn:
            conn.rollback()
        traceback.print_exc()
        print(f"Errore durante il caricamento: {e}")
        
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    # Modifica con il percorso del tuo file CSV
    csv_file = "all-ports.csv"
    load_ports_from_csv(csv_file)