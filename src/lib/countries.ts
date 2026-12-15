// Países (ISO 3166-1 alpha-2) con su nombre en español, inglés, francés e italiano. Archivo generado: se usa igual en el sitio y en la app.
// El valor que se guarda en la dirección es el código ("AR", "GB"...). Las direcciones viejas que tienen el
// nombre escrito a mano ("Argentina", "arg") se siguen entendiendo gracias a normalizeCountry().

export interface Country { code: string; es: string; en: string; fr: string; it: string }

export const COUNTRIES: Country[] = [
  { code: "AD", es: "Andorra", en: "Andorra", fr: "Andorre", it: "Andorra" },
  { code: "AE", es: "Emiratos Árabes Unidos", en: "United Arab Emirates", fr: "Émirats arabes unis", it: "Emirati Arabi Uniti" },
  { code: "AF", es: "Afganistán", en: "Afghanistan", fr: "Afghanistan", it: "Afghanistan" },
  { code: "AG", es: "Antigua y Barbuda", en: "Antigua & Barbuda", fr: "Antigua-et-Barbuda", it: "Antigua e Barbuda" },
  { code: "AI", es: "Anguila", en: "Anguilla", fr: "Anguilla", it: "Anguilla" },
  { code: "AL", es: "Albania", en: "Albania", fr: "Albanie", it: "Albania" },
  { code: "AM", es: "Armenia", en: "Armenia", fr: "Arménie", it: "Armenia" },
  { code: "AO", es: "Angola", en: "Angola", fr: "Angola", it: "Angola" },
  { code: "AQ", es: "Antártida", en: "Antarctica", fr: "Antarctique", it: "Antartide" },
  { code: "AR", es: "Argentina", en: "Argentina", fr: "Argentine", it: "Argentina" },
  { code: "AS", es: "Samoa Americana", en: "American Samoa", fr: "Samoa américaines", it: "Samoa Americane" },
  { code: "AT", es: "Austria", en: "Austria", fr: "Autriche", it: "Austria" },
  { code: "AU", es: "Australia", en: "Australia", fr: "Australie", it: "Australia" },
  { code: "AW", es: "Aruba", en: "Aruba", fr: "Aruba", it: "Aruba" },
  { code: "AX", es: "Islas Åland", en: "Åland Islands", fr: "Îles Åland", it: "Isole Åland" },
  { code: "AZ", es: "Azerbaiyán", en: "Azerbaijan", fr: "Azerbaïdjan", it: "Azerbaigian" },
  { code: "BA", es: "Bosnia-Herzegovina", en: "Bosnia & Herzegovina", fr: "Bosnie-Herzégovine", it: "Bosnia ed Erzegovina" },
  { code: "BB", es: "Barbados", en: "Barbados", fr: "Barbade", it: "Barbados" },
  { code: "BD", es: "Bangladés", en: "Bangladesh", fr: "Bangladesh", it: "Bangladesh" },
  { code: "BE", es: "Bélgica", en: "Belgium", fr: "Belgique", it: "Belgio" },
  { code: "BF", es: "Burkina Faso", en: "Burkina Faso", fr: "Burkina Faso", it: "Burkina Faso" },
  { code: "BG", es: "Bulgaria", en: "Bulgaria", fr: "Bulgarie", it: "Bulgaria" },
  { code: "BH", es: "Baréin", en: "Bahrain", fr: "Bahreïn", it: "Bahrein" },
  { code: "BI", es: "Burundi", en: "Burundi", fr: "Burundi", it: "Burundi" },
  { code: "BJ", es: "Benín", en: "Benin", fr: "Bénin", it: "Benin" },
  { code: "BL", es: "San Bartolomé", en: "St. Barthélemy", fr: "Saint-Barthélemy", it: "Saint-Barthélemy" },
  { code: "BM", es: "Bermudas", en: "Bermuda", fr: "Bermudes", it: "Bermuda" },
  { code: "BN", es: "Brunéi", en: "Brunei", fr: "Brunei", it: "Brunei" },
  { code: "BO", es: "Bolivia", en: "Bolivia", fr: "Bolivie", it: "Bolivia" },
  { code: "BQ", es: "Caribe neerlandés", en: "Caribbean Netherlands", fr: "Pays-Bas caribéens", it: "Caraibi Olandesi" },
  { code: "BR", es: "Brasil", en: "Brazil", fr: "Brésil", it: "Brasile" },
  { code: "BS", es: "Bahamas", en: "Bahamas", fr: "Bahamas", it: "Bahamas" },
  { code: "BT", es: "Bután", en: "Bhutan", fr: "Bhoutan", it: "Bhutan" },
  { code: "BV", es: "Isla Bouvet", en: "Bouvet Island", fr: "Île Bouvet", it: "Isola Bouvet" },
  { code: "BW", es: "Botsuana", en: "Botswana", fr: "Botswana", it: "Botswana" },
  { code: "BY", es: "Bielorrusia", en: "Belarus", fr: "Biélorussie", it: "Bielorussia" },
  { code: "BZ", es: "Belice", en: "Belize", fr: "Belize", it: "Belize" },
  { code: "CA", es: "Canadá", en: "Canada", fr: "Canada", it: "Canada" },
  { code: "CC", es: "Islas Cocos", en: "Cocos (Keeling) Islands", fr: "Îles Cocos", it: "Isole Cocos (Keeling)" },
  { code: "CD", es: "República Democrática del Congo", en: "Congo - Kinshasa", fr: "Congo-Kinshasa", it: "Congo - Kinshasa" },
  { code: "CF", es: "República Centroafricana", en: "Central African Republic", fr: "République centrafricaine", it: "Repubblica Centrafricana" },
  { code: "CG", es: "República del Congo", en: "Congo - Brazzaville", fr: "Congo-Brazzaville", it: "Congo-Brazzaville" },
  { code: "CH", es: "Suiza", en: "Switzerland", fr: "Suisse", it: "Svizzera" },
  { code: "CI", es: "Costa de Marfil", en: "Côte d’Ivoire", fr: "Côte d’Ivoire", it: "Costa d’Avorio" },
  { code: "CK", es: "Islas Cook", en: "Cook Islands", fr: "Îles Cook", it: "Isole Cook" },
  { code: "CL", es: "Chile", en: "Chile", fr: "Chili", it: "Cile" },
  { code: "CM", es: "Camerún", en: "Cameroon", fr: "Cameroun", it: "Camerun" },
  { code: "CN", es: "China", en: "China", fr: "Chine", it: "Cina" },
  { code: "CO", es: "Colombia", en: "Colombia", fr: "Colombie", it: "Colombia" },
  { code: "CR", es: "Costa Rica", en: "Costa Rica", fr: "Costa Rica", it: "Costa Rica" },
  { code: "CU", es: "Cuba", en: "Cuba", fr: "Cuba", it: "Cuba" },
  { code: "CV", es: "Cabo Verde", en: "Cape Verde", fr: "Cap-Vert", it: "Capo Verde" },
  { code: "CW", es: "Curazao", en: "Curaçao", fr: "Curaçao", it: "Curaçao" },
  { code: "CX", es: "Isla de Navidad", en: "Christmas Island", fr: "Île Christmas", it: "Isola Christmas" },
  { code: "CY", es: "Chipre", en: "Cyprus", fr: "Chypre", it: "Cipro" },
  { code: "CZ", es: "Chequia", en: "Czechia", fr: "Tchéquie", it: "Cechia" },
  { code: "DE", es: "Alemania", en: "Germany", fr: "Allemagne", it: "Germania" },
  { code: "DJ", es: "Yibuti", en: "Djibouti", fr: "Djibouti", it: "Gibuti" },
  { code: "DK", es: "Dinamarca", en: "Denmark", fr: "Danemark", it: "Danimarca" },
  { code: "DM", es: "Dominica", en: "Dominica", fr: "Dominique", it: "Dominica" },
  { code: "DO", es: "República Dominicana", en: "Dominican Republic", fr: "République dominicaine", it: "Repubblica Dominicana" },
  { code: "DZ", es: "Argelia", en: "Algeria", fr: "Algérie", it: "Algeria" },
  { code: "EC", es: "Ecuador", en: "Ecuador", fr: "Équateur", it: "Ecuador" },
  { code: "EE", es: "Estonia", en: "Estonia", fr: "Estonie", it: "Estonia" },
  { code: "EG", es: "Egipto", en: "Egypt", fr: "Égypte", it: "Egitto" },
  { code: "EH", es: "Sáhara Occidental", en: "Western Sahara", fr: "Sahara occidental", it: "Sahara Occidentale" },
  { code: "ER", es: "Eritrea", en: "Eritrea", fr: "Érythrée", it: "Eritrea" },
  { code: "ES", es: "España", en: "Spain", fr: "Espagne", it: "Spagna" },
  { code: "ET", es: "Etiopía", en: "Ethiopia", fr: "Éthiopie", it: "Etiopia" },
  { code: "FI", es: "Finlandia", en: "Finland", fr: "Finlande", it: "Finlandia" },
  { code: "FJ", es: "Fiyi", en: "Fiji", fr: "Fidji", it: "Figi" },
  { code: "FK", es: "Islas Malvinas", en: "Falkland Islands", fr: "Îles Malouines", it: "Isole Falkland" },
  { code: "FM", es: "Micronesia", en: "Micronesia", fr: "Micronésie", it: "Micronesia" },
  { code: "FO", es: "Islas Feroe", en: "Faroe Islands", fr: "Îles Féroé", it: "Isole Fær Øer" },
  { code: "FR", es: "Francia", en: "France", fr: "France", it: "Francia" },
  { code: "GA", es: "Gabón", en: "Gabon", fr: "Gabon", it: "Gabon" },
  { code: "GB", es: "Reino Unido", en: "United Kingdom", fr: "Royaume-Uni", it: "Regno Unito" },
  { code: "GD", es: "Granada", en: "Grenada", fr: "Grenade", it: "Grenada" },
  { code: "GE", es: "Georgia", en: "Georgia", fr: "Géorgie", it: "Georgia" },
  { code: "GF", es: "Guayana Francesa", en: "French Guiana", fr: "Guyane française", it: "Guyana Francese" },
  { code: "GG", es: "Guernesey", en: "Guernsey", fr: "Guernesey", it: "Guernsey" },
  { code: "GH", es: "Ghana", en: "Ghana", fr: "Ghana", it: "Ghana" },
  { code: "GI", es: "Gibraltar", en: "Gibraltar", fr: "Gibraltar", it: "Gibilterra" },
  { code: "GL", es: "Groenlandia", en: "Greenland", fr: "Groenland", it: "Groenlandia" },
  { code: "GM", es: "Gambia", en: "Gambia", fr: "Gambie", it: "Gambia" },
  { code: "GN", es: "Guinea", en: "Guinea", fr: "Guinée", it: "Guinea" },
  { code: "GP", es: "Guadalupe", en: "Guadeloupe", fr: "Guadeloupe", it: "Guadalupa" },
  { code: "GQ", es: "Guinea Ecuatorial", en: "Equatorial Guinea", fr: "Guinée équatoriale", it: "Guinea Equatoriale" },
  { code: "GR", es: "Grecia", en: "Greece", fr: "Grèce", it: "Grecia" },
  { code: "GS", es: "Islas Georgia del Sur y Sándwich del Sur", en: "South Georgia & South Sandwich Islands", fr: "Géorgie du Sud-et-les Îles Sandwich du Sud", it: "Georgia del Sud e Sandwich Australi" },
  { code: "GT", es: "Guatemala", en: "Guatemala", fr: "Guatemala", it: "Guatemala" },
  { code: "GU", es: "Guam", en: "Guam", fr: "Guam", it: "Guam" },
  { code: "GW", es: "Guinea-Bisáu", en: "Guinea-Bissau", fr: "Guinée-Bissau", it: "Guinea-Bissau" },
  { code: "GY", es: "Guyana", en: "Guyana", fr: "Guyana", it: "Guyana" },
  { code: "HK", es: "Hong Kong", en: "Hong Kong", fr: "R.A.S. chinoise de Hong Kong", it: "RAS di Hong Kong" },
  { code: "HM", es: "Islas Heard y McDonald", en: "Heard & McDonald Islands", fr: "Îles Heard-et-MacDonald", it: "Isole Heard e McDonald" },
  { code: "HN", es: "Honduras", en: "Honduras", fr: "Honduras", it: "Honduras" },
  { code: "HR", es: "Croacia", en: "Croatia", fr: "Croatie", it: "Croazia" },
  { code: "HT", es: "Haití", en: "Haiti", fr: "Haïti", it: "Haiti" },
  { code: "HU", es: "Hungría", en: "Hungary", fr: "Hongrie", it: "Ungheria" },
  { code: "ID", es: "Indonesia", en: "Indonesia", fr: "Indonésie", it: "Indonesia" },
  { code: "IE", es: "Irlanda", en: "Ireland", fr: "Irlande", it: "Irlanda" },
  { code: "IL", es: "Israel", en: "Israel", fr: "Israël", it: "Israele" },
  { code: "IM", es: "Isla de Man", en: "Isle of Man", fr: "Île de Man", it: "Isola di Man" },
  { code: "IN", es: "India", en: "India", fr: "Inde", it: "India" },
  { code: "IO", es: "Territorio Británico del Océano Índico", en: "British Indian Ocean Territory", fr: "Territoire britannique de l’océan Indien", it: "Territorio Britannico dell’Oceano Indiano" },
  { code: "IQ", es: "Irak", en: "Iraq", fr: "Irak", it: "Iraq" },
  { code: "IR", es: "Irán", en: "Iran", fr: "Iran", it: "Iran" },
  { code: "IS", es: "Islandia", en: "Iceland", fr: "Islande", it: "Islanda" },
  { code: "IT", es: "Italia", en: "Italy", fr: "Italie", it: "Italia" },
  { code: "JE", es: "Jersey", en: "Jersey", fr: "Jersey", it: "Jersey" },
  { code: "JM", es: "Jamaica", en: "Jamaica", fr: "Jamaïque", it: "Giamaica" },
  { code: "JO", es: "Jordania", en: "Jordan", fr: "Jordanie", it: "Giordania" },
  { code: "JP", es: "Japón", en: "Japan", fr: "Japon", it: "Giappone" },
  { code: "KE", es: "Kenia", en: "Kenya", fr: "Kenya", it: "Kenya" },
  { code: "KG", es: "Kirguistán", en: "Kyrgyzstan", fr: "Kirghizstan", it: "Kirghizistan" },
  { code: "KH", es: "Camboya", en: "Cambodia", fr: "Cambodge", it: "Cambogia" },
  { code: "KI", es: "Kiribati", en: "Kiribati", fr: "Kiribati", it: "Kiribati" },
  { code: "KM", es: "Comoras", en: "Comoros", fr: "Comores", it: "Comore" },
  { code: "KN", es: "San Cristóbal y Nieves", en: "St. Kitts & Nevis", fr: "Saint-Christophe-et-Niévès", it: "Saint Kitts e Nevis" },
  { code: "KP", es: "Corea del Norte", en: "North Korea", fr: "Corée du Nord", it: "Corea del Nord" },
  { code: "KR", es: "Corea del Sur", en: "South Korea", fr: "Corée du Sud", it: "Corea del Sud" },
  { code: "KW", es: "Kuwait", en: "Kuwait", fr: "Koweït", it: "Kuwait" },
  { code: "KY", es: "Islas Caimán", en: "Cayman Islands", fr: "Îles Caïmans", it: "Isole Cayman" },
  { code: "KZ", es: "Kazajistán", en: "Kazakhstan", fr: "Kazakhstan", it: "Kazakistan" },
  { code: "LA", es: "Laos", en: "Laos", fr: "Laos", it: "Laos" },
  { code: "LB", es: "Líbano", en: "Lebanon", fr: "Liban", it: "Libano" },
  { code: "LC", es: "Santa Lucía", en: "St. Lucia", fr: "Sainte-Lucie", it: "Saint Lucia" },
  { code: "LI", es: "Liechtenstein", en: "Liechtenstein", fr: "Liechtenstein", it: "Liechtenstein" },
  { code: "LK", es: "Sri Lanka", en: "Sri Lanka", fr: "Sri Lanka", it: "Sri Lanka" },
  { code: "LR", es: "Liberia", en: "Liberia", fr: "Liberia", it: "Liberia" },
  { code: "LS", es: "Lesoto", en: "Lesotho", fr: "Lesotho", it: "Lesotho" },
  { code: "LT", es: "Lituania", en: "Lithuania", fr: "Lituanie", it: "Lituania" },
  { code: "LU", es: "Luxemburgo", en: "Luxembourg", fr: "Luxembourg", it: "Lussemburgo" },
  { code: "LV", es: "Letonia", en: "Latvia", fr: "Lettonie", it: "Lettonia" },
  { code: "LY", es: "Libia", en: "Libya", fr: "Libye", it: "Libia" },
  { code: "MA", es: "Marruecos", en: "Morocco", fr: "Maroc", it: "Marocco" },
  { code: "MC", es: "Mónaco", en: "Monaco", fr: "Monaco", it: "Monaco" },
  { code: "MD", es: "Moldavia", en: "Moldova", fr: "Moldavie", it: "Moldavia" },
  { code: "ME", es: "Montenegro", en: "Montenegro", fr: "Monténégro", it: "Montenegro" },
  { code: "MF", es: "San Martín", en: "St. Martin", fr: "Saint-Martin", it: "Saint Martin" },
  { code: "MG", es: "Madagascar", en: "Madagascar", fr: "Madagascar", it: "Madagascar" },
  { code: "MH", es: "Islas Marshall", en: "Marshall Islands", fr: "Îles Marshall", it: "Isole Marshall" },
  { code: "MK", es: "Macedonia del Norte", en: "North Macedonia", fr: "Macédoine du Nord", it: "Macedonia del Nord" },
  { code: "ML", es: "Mali", en: "Mali", fr: "Mali", it: "Mali" },
  { code: "MM", es: "Myanmar (Birmania)", en: "Myanmar (Burma)", fr: "Myanmar (Birmanie)", it: "Myanmar (Birmania)" },
  { code: "MN", es: "Mongolia", en: "Mongolia", fr: "Mongolie", it: "Mongolia" },
  { code: "MO", es: "Macao", en: "Macao", fr: "R.A.S. chinoise de Macao", it: "RAS di Macao" },
  { code: "MP", es: "Islas Marianas del Norte", en: "Northern Mariana Islands", fr: "Îles Mariannes du Nord", it: "Isole Marianne Settentrionali" },
  { code: "MQ", es: "Martinica", en: "Martinique", fr: "Martinique", it: "Martinica" },
  { code: "MR", es: "Mauritania", en: "Mauritania", fr: "Mauritanie", it: "Mauritania" },
  { code: "MS", es: "Montserrat", en: "Montserrat", fr: "Montserrat", it: "Montserrat" },
  { code: "MT", es: "Malta", en: "Malta", fr: "Malte", it: "Malta" },
  { code: "MU", es: "Mauricio", en: "Mauritius", fr: "Maurice", it: "Mauritius" },
  { code: "MV", es: "Maldivas", en: "Maldives", fr: "Maldives", it: "Maldive" },
  { code: "MW", es: "Malaui", en: "Malawi", fr: "Malawi", it: "Malawi" },
  { code: "MX", es: "México", en: "Mexico", fr: "Mexique", it: "Messico" },
  { code: "MY", es: "Malasia", en: "Malaysia", fr: "Malaisie", it: "Malaysia" },
  { code: "MZ", es: "Mozambique", en: "Mozambique", fr: "Mozambique", it: "Mozambico" },
  { code: "NA", es: "Namibia", en: "Namibia", fr: "Namibie", it: "Namibia" },
  { code: "NC", es: "Nueva Caledonia", en: "New Caledonia", fr: "Nouvelle-Calédonie", it: "Nuova Caledonia" },
  { code: "NE", es: "Níger", en: "Niger", fr: "Niger", it: "Niger" },
  { code: "NF", es: "Isla Norfolk", en: "Norfolk Island", fr: "Île Norfolk", it: "Isola Norfolk" },
  { code: "NG", es: "Nigeria", en: "Nigeria", fr: "Nigeria", it: "Nigeria" },
  { code: "NI", es: "Nicaragua", en: "Nicaragua", fr: "Nicaragua", it: "Nicaragua" },
  { code: "NL", es: "Países Bajos", en: "Netherlands", fr: "Pays-Bas", it: "Paesi Bassi" },
  { code: "NO", es: "Noruega", en: "Norway", fr: "Norvège", it: "Norvegia" },
  { code: "NP", es: "Nepal", en: "Nepal", fr: "Népal", it: "Nepal" },
  { code: "NR", es: "Nauru", en: "Nauru", fr: "Nauru", it: "Nauru" },
  { code: "NU", es: "Niue", en: "Niue", fr: "Niue", it: "Niue" },
  { code: "NZ", es: "Nueva Zelanda", en: "New Zealand", fr: "Nouvelle-Zélande", it: "Nuova Zelanda" },
  { code: "OM", es: "Omán", en: "Oman", fr: "Oman", it: "Oman" },
  { code: "PA", es: "Panamá", en: "Panama", fr: "Panama", it: "Panama" },
  { code: "PE", es: "Perú", en: "Peru", fr: "Pérou", it: "Perù" },
  { code: "PF", es: "Polinesia Francesa", en: "French Polynesia", fr: "Polynésie française", it: "Polinesia Francese" },
  { code: "PG", es: "Papúa Nueva Guinea", en: "Papua New Guinea", fr: "Papouasie-Nouvelle-Guinée", it: "Papua Nuova Guinea" },
  { code: "PH", es: "Filipinas", en: "Philippines", fr: "Philippines", it: "Filippine" },
  { code: "PK", es: "Pakistán", en: "Pakistan", fr: "Pakistan", it: "Pakistan" },
  { code: "PL", es: "Polonia", en: "Poland", fr: "Pologne", it: "Polonia" },
  { code: "PM", es: "San Pedro y Miquelón", en: "St. Pierre & Miquelon", fr: "Saint-Pierre-et-Miquelon", it: "Saint-Pierre e Miquelon" },
  { code: "PN", es: "Islas Pitcairn", en: "Pitcairn Islands", fr: "Îles Pitcairn", it: "Isole Pitcairn" },
  { code: "PR", es: "Puerto Rico", en: "Puerto Rico", fr: "Porto Rico", it: "Portorico" },
  { code: "PS", es: "Territorios Palestinos", en: "Palestinian Territories", fr: "Territoires palestiniens", it: "Territori Palestinesi" },
  { code: "PT", es: "Portugal", en: "Portugal", fr: "Portugal", it: "Portogallo" },
  { code: "PW", es: "Palaos", en: "Palau", fr: "Palaos", it: "Palau" },
  { code: "PY", es: "Paraguay", en: "Paraguay", fr: "Paraguay", it: "Paraguay" },
  { code: "QA", es: "Catar", en: "Qatar", fr: "Qatar", it: "Qatar" },
  { code: "RE", es: "Reunión", en: "Réunion", fr: "La Réunion", it: "Riunione" },
  { code: "RO", es: "Rumania", en: "Romania", fr: "Roumanie", it: "Romania" },
  { code: "RS", es: "Serbia", en: "Serbia", fr: "Serbie", it: "Serbia" },
  { code: "RU", es: "Rusia", en: "Russia", fr: "Russie", it: "Russia" },
  { code: "RW", es: "Ruanda", en: "Rwanda", fr: "Rwanda", it: "Ruanda" },
  { code: "SA", es: "Arabia Saudita", en: "Saudi Arabia", fr: "Arabie saoudite", it: "Arabia Saudita" },
  { code: "SB", es: "Islas Salomón", en: "Solomon Islands", fr: "Îles Salomon", it: "Isole Salomone" },
  { code: "SC", es: "Seychelles", en: "Seychelles", fr: "Seychelles", it: "Seychelles" },
  { code: "SD", es: "Sudán", en: "Sudan", fr: "Soudan", it: "Sudan" },
  { code: "SE", es: "Suecia", en: "Sweden", fr: "Suède", it: "Svezia" },
  { code: "SG", es: "Singapur", en: "Singapore", fr: "Singapour", it: "Singapore" },
  { code: "SH", es: "Santa Elena", en: "St. Helena", fr: "Sainte-Hélène", it: "Sant’Elena" },
  { code: "SI", es: "Eslovenia", en: "Slovenia", fr: "Slovénie", it: "Slovenia" },
  { code: "SJ", es: "Svalbard y Jan Mayen", en: "Svalbard & Jan Mayen", fr: "Svalbard et Jan Mayen", it: "Svalbard e Jan Mayen" },
  { code: "SK", es: "Eslovaquia", en: "Slovakia", fr: "Slovaquie", it: "Slovacchia" },
  { code: "SL", es: "Sierra Leona", en: "Sierra Leone", fr: "Sierra Leone", it: "Sierra Leone" },
  { code: "SM", es: "San Marino", en: "San Marino", fr: "Saint-Marin", it: "San Marino" },
  { code: "SN", es: "Senegal", en: "Senegal", fr: "Sénégal", it: "Senegal" },
  { code: "SO", es: "Somalia", en: "Somalia", fr: "Somalie", it: "Somalia" },
  { code: "SR", es: "Surinam", en: "Suriname", fr: "Suriname", it: "Suriname" },
  { code: "SS", es: "Sudán del Sur", en: "South Sudan", fr: "Soudan du Sud", it: "Sud Sudan" },
  { code: "ST", es: "Santo Tomé y Príncipe", en: "São Tomé & Príncipe", fr: "Sao Tomé-et-Principe", it: "São Tomé e Príncipe" },
  { code: "SV", es: "El Salvador", en: "El Salvador", fr: "Salvador", it: "El Salvador" },
  { code: "SX", es: "Sint Maarten", en: "Sint Maarten", fr: "Saint-Martin (partie néerlandaise)", it: "Sint Maarten" },
  { code: "SY", es: "Siria", en: "Syria", fr: "Syrie", it: "Siria" },
  { code: "SZ", es: "Esuatini", en: "Eswatini", fr: "Eswatini", it: "Eswatini" },
  { code: "TC", es: "Islas Turcas y Caicos", en: "Turks & Caicos Islands", fr: "Îles Turques-et-Caïques", it: "Isole Turks e Caicos" },
  { code: "TD", es: "Chad", en: "Chad", fr: "Tchad", it: "Ciad" },
  { code: "TF", es: "Territorios Australes Franceses", en: "French Southern Territories", fr: "Terres australes françaises", it: "Terre Australi Francesi" },
  { code: "TG", es: "Togo", en: "Togo", fr: "Togo", it: "Togo" },
  { code: "TH", es: "Tailandia", en: "Thailand", fr: "Thaïlande", it: "Thailandia" },
  { code: "TJ", es: "Tayikistán", en: "Tajikistan", fr: "Tadjikistan", it: "Tagikistan" },
  { code: "TK", es: "Tokelau", en: "Tokelau", fr: "Tokelau", it: "Tokelau" },
  { code: "TL", es: "Timor Oriental", en: "Timor-Leste", fr: "Timor oriental", it: "Timor Est" },
  { code: "TM", es: "Turkmenistán", en: "Turkmenistan", fr: "Turkménistan", it: "Turkmenistan" },
  { code: "TN", es: "Túnez", en: "Tunisia", fr: "Tunisie", it: "Tunisia" },
  { code: "TO", es: "Tonga", en: "Tonga", fr: "Tonga", it: "Tonga" },
  { code: "TR", es: "Turquía", en: "Türkiye", fr: "Turquie", it: "Turchia" },
  { code: "TT", es: "Trinidad y Tobago", en: "Trinidad & Tobago", fr: "Trinité-et-Tobago", it: "Trinidad e Tobago" },
  { code: "TV", es: "Tuvalu", en: "Tuvalu", fr: "Tuvalu", it: "Tuvalu" },
  { code: "TW", es: "Taiwán", en: "Taiwan", fr: "Taïwan", it: "Taiwan" },
  { code: "TZ", es: "Tanzania", en: "Tanzania", fr: "Tanzanie", it: "Tanzania" },
  { code: "UA", es: "Ucrania", en: "Ukraine", fr: "Ukraine", it: "Ucraina" },
  { code: "UG", es: "Uganda", en: "Uganda", fr: "Ouganda", it: "Uganda" },
  { code: "UM", es: "Islas Ultramarinas de EE.UU.", en: "U.S. Outlying Islands", fr: "Îles mineures éloignées des États-Unis", it: "Isole Minori Esterne degli Stati Uniti" },
  { code: "US", es: "Estados Unidos", en: "United States", fr: "États-Unis", it: "Stati Uniti" },
  { code: "UY", es: "Uruguay", en: "Uruguay", fr: "Uruguay", it: "Uruguay" },
  { code: "UZ", es: "Uzbekistán", en: "Uzbekistan", fr: "Ouzbékistan", it: "Uzbekistan" },
  { code: "VA", es: "Ciudad del Vaticano", en: "Vatican City", fr: "État de la Cité du Vatican", it: "Città del Vaticano" },
  { code: "VC", es: "San Vicente y las Granadinas", en: "St. Vincent & Grenadines", fr: "Saint-Vincent-et-les Grenadines", it: "Saint Vincent e Grenadine" },
  { code: "VE", es: "Venezuela", en: "Venezuela", fr: "Venezuela", it: "Venezuela" },
  { code: "VG", es: "Islas Vírgenes Británicas", en: "British Virgin Islands", fr: "Îles Vierges britanniques", it: "Isole Vergini Britanniche" },
  { code: "VI", es: "Islas Vírgenes de EE. UU.", en: "U.S. Virgin Islands", fr: "Îles Vierges des États-Unis", it: "Isole Vergini Americane" },
  { code: "VN", es: "Vietnam", en: "Vietnam", fr: "Viêt Nam", it: "Vietnam" },
  { code: "VU", es: "Vanuatu", en: "Vanuatu", fr: "Vanuatu", it: "Vanuatu" },
  { code: "WF", es: "Wallis y Futuna", en: "Wallis & Futuna", fr: "Wallis-et-Futuna", it: "Wallis e Futuna" },
  { code: "WS", es: "Samoa", en: "Samoa", fr: "Samoa", it: "Samoa" },
  { code: "YE", es: "Yemen", en: "Yemen", fr: "Yémen", it: "Yemen" },
  { code: "YT", es: "Mayotte", en: "Mayotte", fr: "Mayotte", it: "Mayotte" },
  { code: "ZA", es: "Sudáfrica", en: "South Africa", fr: "Afrique du Sud", it: "Sudafrica" },
  { code: "ZM", es: "Zambia", en: "Zambia", fr: "Zambie", it: "Zambia" },
  { code: "ZW", es: "Zimbabue", en: "Zimbabwe", fr: "Zimbabwe", it: "Zimbabwe" },
  { code: "XK", es: "Kosovo", en: "Kosovo", fr: "Kosovo", it: "Kosovo" },
]

// Orden alfabético ya calculado (por nombre en cada idioma), así no hace falta Intl en el teléfono.
const ORDER_ES: string[] = ["AF","AL","DE","AD","AO","AI","AQ","AG","SA","DZ","AR","AM","AW","AU","AT","AZ","BS","BD","BB","BH","BE","BZ","BJ","BM","BY","BO","BA","BW","BR","BN","BG","BF","BI","BT","CV","KH","CM","CA","BQ","QA","TD","CZ","CL","CN","CY","VA","CO","KM","KP","KR","CI","CR","HR","CU","CW","DK","DM","EC","EG","SV","AE","ER","SK","SI","ES","US","EE","SZ","ET","PH","FI","FJ","FR","GA","GM","GE","GH","GI","GD","GR","GL","GP","GU","GT","GF","GG","GN","GQ","GW","GY","HT","HN","HK","HU","IN","ID","IQ","IR","IE","BV","IM","CX","NF","IS","AX","KY","CC","CK","FO","GS","HM","FK","MP","MH","PN","SB","TC","UM","VG","VI","IL","IT","JM","JP","JE","JO","KZ","KE","KG","KI","XK","KW","LA","LS","LV","LB","LR","LY","LI","LT","LU","MO","MK","MG","MY","MW","MV","ML","MT","MA","MQ","MU","MR","YT","MX","FM","MD","MC","MN","ME","MS","MZ","MM","NA","NR","NP","NI","NE","NG","NU","NO","NC","NZ","OM","NL","PK","PW","PA","PG","PY","PE","PF","PL","PT","PR","GB","CF","CG","CD","DO","RE","RW","RO","RU","EH","WS","AS","BL","KN","SM","MF","PM","VC","SH","LC","ST","SN","RS","SC","SL","SG","SX","SY","SO","LK","ZA","SD","SS","SE","CH","SR","SJ","TH","TW","TZ","TJ","IO","TF","PS","TL","TG","TK","TO","TT","TN","TM","TR","TV","UA","UG","UY","UZ","VU","VE","VN","WF","YE","DJ","ZM","ZW"]
const ORDER_EN: string[] = ["AF","AX","AL","DZ","AS","AD","AO","AI","AQ","AG","AR","AM","AW","AU","AT","AZ","BS","BH","BD","BB","BY","BE","BZ","BJ","BM","BT","BO","BA","BW","BV","BR","IO","VG","BN","BG","BF","BI","KH","CM","CA","CV","BQ","KY","CF","TD","CL","CN","CX","CC","CO","KM","CG","CD","CK","CR","CI","HR","CU","CW","CY","CZ","DK","DJ","DM","DO","EC","EG","SV","GQ","ER","EE","SZ","ET","FK","FO","FJ","FI","FR","GF","PF","TF","GA","GM","GE","DE","GH","GI","GR","GL","GD","GP","GU","GT","GG","GN","GW","GY","HT","HM","HN","HK","HU","IS","IN","ID","IR","IQ","IE","IM","IL","IT","JM","JP","JE","JO","KZ","KE","KI","XK","KW","KG","LA","LV","LB","LS","LR","LY","LI","LT","LU","MO","MG","MW","MY","MV","ML","MT","MH","MQ","MR","MU","YT","MX","FM","MD","MC","MN","ME","MS","MA","MZ","MM","NA","NR","NP","NL","NC","NZ","NI","NE","NG","NU","NF","KP","MK","MP","NO","OM","PK","PW","PS","PA","PG","PY","PE","PH","PN","PL","PT","PR","QA","RE","RO","RU","RW","WS","SM","ST","SA","SN","RS","SC","SL","SG","SX","SK","SI","SB","SO","ZA","GS","KR","SS","ES","LK","BL","SH","KN","LC","MF","PM","VC","SD","SR","SJ","SE","CH","SY","TW","TJ","TZ","TH","TL","TG","TK","TO","TT","TN","TR","TM","TC","TV","UM","VI","UG","UA","AE","GB","US","UY","UZ","VU","VA","VE","VN","WF","EH","YE","ZM","ZW"]
const ORDER_FR: string[] = ["AF","ZA","AL","DZ","DE","AD","AO","AI","AQ","AG","SA","AR","AM","AW","AU","AT","AZ","BS","BH","BD","BB","BE","BZ","BJ","BM","BT","BY","BO","BA","BW","BR","BN","BG","BF","BI","KH","CM","CA","CV","CL","CN","CY","CO","KM","CG","CD","KP","KR","CR","CI","HR","CU","CW","DK","DJ","DM","EG","AE","EC","ER","ES","EE","SZ","VA","US","ET","FJ","FI","FR","GA","GM","GE","GS","GH","GI","GR","GD","GL","GP","GU","GT","GG","GN","GQ","GW","GY","GF","HT","HN","HU","BV","CX","IM","NF","AX","KY","CC","CK","FO","HM","FK","MP","MH","UM","PN","SB","TC","VG","VI","IN","ID","IQ","IR","IE","IS","IL","IT","JM","JP","JE","JO","KZ","KE","KG","KI","XK","KW","RE","LA","LS","LV","LB","LR","LY","LI","LT","LU","MK","MG","MY","MW","MV","ML","MT","MA","MQ","MU","MR","YT","MX","FM","MD","MC","MN","ME","MS","MZ","MM","NA","NR","NP","NI","NE","NG","NU","NO","NC","NZ","OM","UG","UZ","PK","PW","PA","PG","PY","NL","BQ","PE","PH","PL","PF","PR","PT","QA","HK","MO","CF","DO","RO","GB","RU","RW","EH","BL","KN","SM","MF","SX","PM","VC","SH","LC","SV","WS","AS","ST","SN","RS","SC","SL","SG","SK","SI","SO","SD","SS","LK","SE","CH","SR","SJ","SY","TJ","TW","TZ","TD","CZ","TF","IO","PS","TH","TL","TG","TK","TO","TT","TN","TM","TR","TV","UA","UY","VU","VE","VN","WF","YE","ZM","ZW"]
const ORDER_IT: string[] = ["AF","AL","DZ","AD","AO","AI","AQ","AG","SA","AR","AM","AW","AU","AT","AZ","BS","BH","BD","BB","BE","BZ","BJ","BM","BT","BY","BO","BA","BW","BR","BN","BG","BF","BI","KH","CM","CA","CV","BQ","CZ","TD","CL","CN","CY","VA","CO","KM","CD","CG","KP","KR","CI","CR","HR","CU","CW","DK","DM","EC","EG","SV","AE","ER","EE","SZ","ET","FJ","PH","FI","FR","GA","GM","GE","GS","DE","GH","JM","JP","GI","DJ","JO","GR","GD","GL","GP","GU","GT","GG","GN","GQ","GW","GY","GF","HT","HN","IN","ID","IR","IQ","IE","IS","BV","CX","IM","NF","AX","KY","CC","CK","FO","FK","HM","MP","MH","UM","PN","SB","TC","VI","VG","IL","IT","JE","KZ","KE","KG","KI","XK","KW","LA","LS","LV","LB","LR","LY","LI","LT","LU","MK","MG","MW","MY","MV","ML","MT","MA","MQ","MR","MU","YT","MX","FM","MD","MC","MN","ME","MS","MZ","MM","NA","NR","NP","NI","NE","NG","NU","NO","NC","NZ","OM","NL","PK","PW","PA","PG","PY","PE","PF","PL","PT","PR","QA","HK","MO","GB","CF","DO","RE","RO","RW","RU","EH","KN","LC","MF","VC","BL","PM","WS","AS","SM","SH","ST","SN","RS","SC","SL","SG","SX","SY","SK","SI","SO","ES","LK","US","SS","ZA","SD","SR","SJ","SE","CH","TJ","TW","TZ","TF","PS","IO","TH","TL","TG","TK","TO","TT","TN","TR","TM","TV","UA","UG","HU","UY","UZ","VU","VE","VN","WF","YE","ZM","ZW"]

const BY_CODE: Record<string, Country> = {}
for (const c of COUNTRIES) BY_CODE[c.code] = c

/** Todos los países ordenados alfabéticamente según el idioma. */
export function countryOptions(lang: string): Country[] {
  return (lang === 'es' ? ORDER_ES : lang === 'fr' ? ORDER_FR : lang === 'it' ? ORDER_IT : ORDER_EN).map(code => BY_CODE[code])
}

/** Minúsculas y sin acentos ni signos, para comparar lo que escribió una persona. */
export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

// Nombres que la gente escribe a mano y no coinciden con el oficial
const ALIASES: Record<string, string> = {
  'uk': 'GB', 'u k': 'GB', 'great britain': 'GB', 'gran bretana': 'GB', 'england': 'GB', 'inglaterra': 'GB', 'escocia': 'GB', 'scotland': 'GB', 'gales': 'GB', 'wales': 'GB',
  'usa': 'US', 'u s a': 'US', 'us': 'US', 'eeuu': 'US', 'ee uu': 'US', 'united states of america': 'US', 'estados unidos de america': 'US', 'america': 'US',
  'mejico': 'MX', 'holanda': 'NL', 'paises bajos': 'NL', 'netherlands': 'NL', 'the netherlands': 'NL', 'republica checa': 'CZ', 'czech republic': 'CZ',
  'corea': 'KR', 'south korea': 'KR', 'korea': 'KR', 'rusia': 'RU', 'russia': 'RU', 'espana': 'ES', 'spain': 'ES', 'italia': 'IT', 'alemania': 'DE', 'germany': 'DE',
  'francia': 'FR', 'suiza': 'CH', 'switzerland': 'CH', 'brasil': 'BR', 'brazil': 'BR', 'turquia': 'TR', 'turkey': 'TR', 'emiratos': 'AE', 'dubai': 'AE', 'uae': 'AE',
  'islas falkland': 'FK', 'falklands': 'FK', 'malvinas': 'FK', 'birmania': 'MM', 'burma': 'MM', 'costa de marfil': 'CI', 'ivory coast': 'CI', 'china continental': 'CN',
}

const BY_NAME: Record<string, string> = {}
for (const c of COUNTRIES) { BY_NAME[normalizeText(c.es)] = c.code; BY_NAME[normalizeText(c.en)] = c.code; BY_NAME[normalizeText(c.fr)] = c.code; BY_NAME[normalizeText(c.it)] = c.code }

/** Devuelve el código ISO ("AR") de lo que se le pase (un código, el nombre en español o en inglés, o un alias), o '' si no lo reconoce. */
export function normalizeCountry(value: string | null | undefined): string {
  if (!value) return ''
  const raw = value.trim()
  if (/^[A-Za-z]{2}$/.test(raw) && BY_CODE[raw.toUpperCase()]) return raw.toUpperCase()
  const key = normalizeText(raw)
  return BY_NAME[key] ?? ALIASES[key] ?? ''
}

/** Nombre para mostrar. Si no se reconoce lo guardado (texto viejo escrito a mano), se muestra tal cual. */
export function countryName(value: string | null | undefined, lang: string): string {
  if (!value) return ''
  const code = normalizeCountry(value)
  if (!code) return value
  const c = BY_CODE[code]
  return lang === 'es' ? c.es : lang === 'fr' ? c.fr : lang === 'it' ? c.it : c.en
}

const ALIAS_KEYS_BY_CODE: Record<string, string[]> = {}
for (const [k, code] of Object.entries(ALIASES)) (ALIAS_KEYS_BY_CODE[code] ??= []).push(k)

/** Filtra para un buscador: ignora acentos y mayúsculas, y busca en ambos idiomas, en el código y en los alias ("turkey", "usa", "holanda"). */
export function searchCountries(query: string, lang: string): Country[] {
  const all = countryOptions(lang)
  const q = normalizeText(query)
  if (!q) return all
  return all.filter(c =>
    normalizeText(c.es).includes(q) || normalizeText(c.en).includes(q) || normalizeText(c.fr).includes(q) || normalizeText(c.it).includes(q) || c.code.toLowerCase() === q ||
    (ALIAS_KEYS_BY_CODE[c.code] ?? []).some(a => a.includes(q)))
}
