// Tiap soal: t = pertanyaan, j = 5 tingkat jawaban dari paling umum ke paling langka.
// Pisahkan jawaban dengan koma; tulis ejaan lain dengan "=", mis. "Jawa Barat=Jabar".
// Tingkat kelangkaan adalah perkiraan, bukan hasil survei. Silakan digeser.
const SOAL = [
{t:"Sebutkan provinsi di Indonesia", j:[
"DKI Jakarta=Jakarta=DKI, Jawa Barat=Jabar, Jawa Tengah=Jateng, Jawa Timur=Jatim, Bali",
"DI Yogyakarta=Yogyakarta=Jogja=DIY=Jogjakarta=Daerah Istimewa Yogyakarta, Banten, Aceh=Nanggroe Aceh Darussalam, Sumatera Utara=Sumut, Sumatera Barat=Sumbar, Lampung, Papua",
"Sumatera Selatan=Sumsel, Riau, Kalimantan Timur=Kaltim, Kalimantan Barat=Kalbar, Sulawesi Selatan=Sulsel, Nusa Tenggara Barat=NTB, Nusa Tenggara Timur=NTT, Maluku",
"Jambi, Bengkulu, Kepulauan Riau=Kepri, Kalimantan Selatan=Kalsel, Kalimantan Tengah=Kalteng, Sulawesi Utara=Sulut, Sulawesi Tengah=Sulteng, Papua Barat, Kepulauan Bangka Belitung=Bangka Belitung=Babel",
"Gorontalo, Sulawesi Barat=Sulbar, Sulawesi Tenggara=Sultra, Kalimantan Utara=Kaltara, Maluku Utara=Malut, Papua Barat Daya, Papua Selatan, Papua Tengah, Papua Pegunungan"]},
{t:"Sebutkan kabupaten atau kota di Jawa Timur", j:[
"Surabaya, Malang, Sidoarjo",
"Batu, Kediri, Gresik, Banyuwangi, Jember, Madiun",
"Blitar, Mojokerto, Pasuruan, Probolinggo, Lamongan, Jombang, Tuban",
"Ponorogo, Tulungagung, Bojonegoro, Nganjuk, Ngawi, Pacitan, Lumajang, Bangkalan, Sumenep",
"Magetan, Trenggalek, Bondowoso, Situbondo, Pamekasan, Sampang"]},
{t:"Sebutkan kabupaten atau kota di Jawa Tengah", j:[
"Semarang, Surakarta=Solo, Magelang",
"Tegal, Pekalongan, Kudus, Klaten, Salatiga, Jepara",
"Brebes, Cilacap, Demak, Boyolali, Wonosobo, Banyumas, Pati",
"Kebumen, Sragen, Wonogiri, Purworejo, Kendal, Sukoharjo, Karanganyar, Pemalang, Rembang",
"Batang, Blora, Grobogan, Temanggung, Purbalingga, Banjarnegara"]},
{t:"Sebutkan kabupaten atau kota di Jawa Barat", j:[
"Bandung, Bogor, Bekasi, Depok",
"Cirebon, Garut, Tasikmalaya=Tasik, Sukabumi",
"Cianjur, Karawang, Cimahi, Sumedang, Subang",
"Purwakarta, Indramayu, Kuningan, Pangandaran, Ciamis",
"Majalengka, Banjar, Bandung Barat"]},
{t:"Sebutkan ibu kota provinsi di Indonesia", j:[
"Jakarta, Bandung, Surabaya, Semarang, Denpasar",
"Medan, Yogyakarta=Jogja=Jogjakarta, Makassar=Ujung Pandang, Padang, Palembang, Banda Aceh",
"Serang, Samarinda, Pontianak, Banjarmasin, Bandar Lampung=Lampung, Pekanbaru, Manado, Jayapura",
"Mataram, Kupang, Ambon, Palu, Jambi, Bengkulu, Palangka Raya, Kendari, Manokwari",
"Gorontalo, Mamuju, Tanjung Selor, Tanjungpinang, Pangkalpinang, Sofifi, Sorong, Merauke, Nabire, Wamena=Jayawijaya"]},
{t:"Sebutkan negara di Afrika", j:[
"Mesir, Afrika Selatan=Afsel, Maroko, Nigeria",
"Kamerun, Ghana, Senegal, Kenya, Aljazair, Tunisia, Somalia, Pantai Gading",
"Etiopia=Ethiopia, Libya, Sudan, Kongo=Republik Kongo, Uganda, Madagaskar, Mali, Zimbabwe, Tanzania, Republik Demokratik Kongo=RD Kongo=Kongo Kinshasa",
"Rwanda, Angola, Zambia, Mozambik, Namibia, Botswana, Niger, Chad, Gabon, Togo, Guinea, Liberia, Sierra Leone, Gambia, Sudan Selatan, Tanjung Verde=Cape Verde=Cabo Verde, Burkina Faso, Mauritius",
"Benin, Burundi, Komoro, Djibouti=Jibuti, Guinea Khatulistiwa, Eritrea, Eswatini=Swaziland, Guinea-Bissau, Lesotho, Malawi, Mauritania, Sao Tome dan Principe=Sao Tome, Seychelles, Republik Afrika Tengah=Afrika Tengah"]},
{t:"Sebutkan negara di Eropa", j:[
"Inggris=Britania Raya, Prancis=Perancis, Jerman, Italia, Spanyol, Belanda",
"Portugal, Rusia, Swiss, Belgia, Turki, Polandia, Swedia, Norwegia, Yunani",
"Denmark, Finlandia, Ukraina, Austria, Kroasia, Irlandia, Skotlandia, Wales, Hungaria=Hongaria, Ceko=Republik Ceko, Islandia, Vatikan",
"Rumania, Serbia, Bulgaria, Slovakia, Albania, Bosnia dan Herzegovina=Bosnia=Bosnia Herzegovina, Belarus=Belarusia, Luksemburg, Monako, Georgia, Irlandia Utara",
"Slovenia, Estonia, Latvia, Lituania=Lithuania, Moldova, Montenegro, Makedonia Utara=Makedonia, Malta, Andorra, Liechtenstein, San Marino, Siprus, Kosovo, Armenia, Azerbaijan, Kazakhstan"]},
{t:"Sebutkan negara di Asia", j:[
"Indonesia, Malaysia, Singapura, Jepang, Korea Selatan=Korsel, Tiongkok=Cina=China, Thailand",
"Arab Saudi=Saudi Arabia, India, Vietnam, Filipina, Korea Utara=Korut, Brunei Darussalam=Brunei, Palestina, Kamboja, Myanmar",
"Irak, Iran, Laos, Timor Leste, Turki, Qatar, Uni Emirat Arab=UEA, Pakistan, Suriah, Israel, Taiwan, Bangladesh",
"Yaman, Yordania, Lebanon, Kuwait, Oman, Nepal, Sri Lanka, Afganistan=Afghanistan, Mongolia, Uzbekistan, Rusia, Bahrain",
"Bhutan, Maladewa=Maldives, Kazakhstan, Kirgizstan=Kirgistan=Kyrgyzstan, Tajikistan, Turkmenistan, Armenia, Azerbaijan, Georgia, Siprus"]},
{t:"Sebutkan negara di Amerika Selatan", j:[
"Brasil=Brazil, Argentina", "Uruguay, Kolombia, Cile=Chile", "Peru, Paraguay, Ekuador, Venezuela", "Bolivia", "Suriname, Guyana"]},
{t:"Sebutkan unsur kimia", j:[
"Oksigen, Hidrogen, Karbon, Emas=Aurum, Besi=Ferrum",
"Nitrogen, Perak=Argentum, Natrium=Sodium, Kalium=Potasium, Helium, Tembaga=Cuprum, Kalsium",
"Klorin=Klor, Magnesium, Aluminium, Belerang=Sulfur, Seng=Zink, Timah=Stannum, Timbal=Plumbum, Raksa=Merkuri=Hidrargirum, Uranium, Iodin=Yodium, Neon, Fosfor, Silikon, Nikel, Fluorin=Fluor, Platina=Platinum",
"Argon, Boron, Litium=Lithium, Berilium, Titanium, Kromium=Krom, Mangan, Kobalt, Arsen, Bromin=Brom, Kripton, Xenon, Radon, Barium, Radium, Plutonium, Wolfram=Tungsten, Stronsium, Selenium, Galium, Kadmium, Sesium, Rubidium, Fransium, Vanadium",
"Skandium, Germanium, Itrium, Zirkonium, Niobium, Molibdenum=Molibden, Teknesium, Rutenium, Rodium, Paladium, Indium, Antimon, Telurium, Lantanum, Serium, Praseodimium, Neodimium, Prometium, Samarium, Europium, Gadolinium, Terbium, Disprosium, Holmium, Erbium, Tulium, Iterbium, Lutesium, Hafnium, Tantalum, Renium, Osmium, Iridium, Talium, Bismut, Polonium, Astatin, Aktinium, Torium, Protaktinium, Neptunium, Amerisium, Kurium, Berkelium, Kalifornium, Einsteinium, Fermium, Mendelevium, Nobelium, Lawrensium, Rutherfordium, Dubnium, Seaborgium, Bohrium, Hassium, Meitnerium, Darmstadtium, Roentgenium, Kopernisium, Nihonium, Flerovium, Moskovium, Livermorium, Tennessine, Oganesson"]},
{t:"Sebutkan gunung di Indonesia", j:[
"Merapi, Semeru, Bromo, Rinjani",
"Merbabu, Krakatau=Anak Krakatau, Gede, Tangkuban Perahu=Tangkuban Parahu, Salak, Slamet, Agung, Kerinci",
"Sumbing, Sindoro=Sundoro, Lawu, Prau=Prahu, Pangrango, Papandayan, Tambora, Kelud, Jaya Wijaya=Puncak Jaya=Carstensz, Sinabung, Ijen, Batur, Arjuno=Arjuna, Marapi, Ciremai=Cereme",
"Guntur, Cikuray, Welirang, Argopuro, Raung, Penanggungan, Andong, Ungaran, Muria, Galunggung, Singgalang, Lewotobi, Kelimutu, Latimojong, Leuser, Dempo, Burangrang, Sibayak, Talang, Kawi, Butak, Halimun",
"Gamalama, Lokon, Soputan, Karangetang, Ibu, Dukono, Binaiya, Bawakaraeng, Klabat, Egon, Inerie, Ile Lewotolok=Lewotolok, Trikora, Mandala, Talamau, Seulawah, Patuha, Malabar, Tampomas, Sanggabuana, Batukaru, Kaba, Awu, Mahawu, Telomoyo, Gamkonora, Mutis, Wilis, Ebulobo, Tandikat, Baluran, Karang, Pulosari"]},
{t:"Sebutkan pulau di Indonesia", j:[
"Jawa, Sumatera=Sumatra, Kalimantan=Borneo, Sulawesi, Bali, Papua",
"Lombok, Madura, Batam, Komodo, Flores, Nias, Bangka, Belitung",
"Sumba, Sumbawa, Timor, Bintan, Ambon, Halmahera, Seram, Gili Trawangan, Karimunjawa, Weh=Sabang, Nusa Penida, Buton, Samosir, Nusakambangan, Tidung, Pramuka, Pari",
"Ternate, Tidore, Buru, Siberut, Rinca, Padar, Derawan, Alor, Rote, Lembata, Selayar, Bunaken, Natuna, Biak, Simeulue, Bawean, Misool, Waigeo, Karimun, Tarakan, Gili Air, Gili Meno, Nusa Lembongan, Harapan, Maratua, Enggano, Nunukan, Sebatik",
"Miangas, Rondo, Salawati, Batanta, Yapen, Muna, Wakatobi=Wangi-Wangi, Kakaban, Moyo, Satonda, Adonara, Solor, Sabu=Sawu, Nusa Ceningan, Kangean, Morotai, Bacan, Obi, Tanimbar=Yamdena, Kei Besar, Kei Kecil, Aru, Wetar, Saparua, Haruku, Banda Neira, Sipora, Pagai Utara, Pagai Selatan, Mursala, Banyak, Rupat, Bengkalis, Singkep, Lingga, Laut, Sangihe, Talaud, Siau, Peleng, Togean, Kabaena, Tomia, Binongko, Kaledupa, Marore, Dana, Numfor, Sangiang, Panaitan, Peucang, Sempu, Raas, Sapudi, Kisar, Leti, Lepar, Rempang, Galang, Penyengat"]},
{t:"Sebutkan nama buah", j:[
"Apel, Jeruk, Mangga, Pisang, Semangka, Anggur",
"Durian=Duren, Melon, Pepaya, Nanas, Rambutan, Stroberi=Strawberry, Alpukat=Avokad, Salak, Manggis, Buah Naga",
"Jambu=Jambu Biji, Jambu Air, Kelengkeng=Lengkeng, Sirsak, Belimbing, Nangka, Pir, Kelapa, Kiwi, Leci, Duku, Ceri, Sawo, Markisa, Lemon, Kurma",
"Srikaya, Kedondong, Cempedak, Langsat, Delima, Plum, Persik, Blewah, Sukun, Bluberi=Blueberry, Raspberi=Raspberry, Murbei, Kesemek, Aprikot, Zaitun, Tomat, Jeruk Bali, Timun Suri, Matoa, Asam Jawa, Ara=Tin, Jeruk Nipis, Blackberry",
"Kecapi, Menteng=Kepundung, Gandaria, Bisbul, Buni, Kepel, Namnam, Lontar=Siwalan, Kawista, Ceremai=Cermai, Mundu, Gowok, Rukam, Carica, Terong Belanda, Kemang, Kweni, Jamblang=Duwet, Kersen=Talok, Nipah, Lobi-Lobi, Maja, Jeruk Purut, Ciplukan, Mengkudu=Pace, Rambusa, Pulasan=Kapulasan, Jambu Monyet, Jambu Bol, Lai"]},
{t:"Sebutkan nama sayuran", j:[
"Bayam, Kangkung, Wortel, Kol=Kubis, Sawi",
"Brokoli, Kentang, Tomat, Terong=Terung, Timun=Mentimun=Ketimun, Buncis, Tauge=Toge=Kecambah, Selada",
"Kembang Kol, Kacang Panjang, Jagung, Labu Siam, Pare=Paria, Pakcoy=Pokcoy, Seledri, Daun Bawang, Daun Singkong, Labu, Lobak, Paprika, Jamur, Cabai=Cabe, Bawang, Bawang Merah, Bawang Putih, Kemangi, Rebung",
"Asparagus, Oyong=Gambas, Daun Pepaya, Kacang Polong, Nangka Muda=Gori, Jantung Pisang, Daun Katuk=Katuk, Kailan, Petai=Pete, Jengkol, Genjer, Bit, Kale, Zukini, Okra, Daun Kelor=Kelor, Edamame, Leunca, Ubi, Singkong, Daun Ubi, Bawang Bombai, Daun Melinjo, Melinjo",
"Kecipir, Pakis, Kenikir, Beluntas, Pohpohan, Selada Air, Semanggi, Artichoke, Turi=Bunga Turi, Krokot, Daun Pegagan=Pegagan, Mangkokan, Kecombrang, Tespong, Komak, Koro, Bunga Pepaya, Daun Mengkudu, Labu Air, Gedi"]},
{t:"Sebutkan bumbu atau rempah dapur", j:[
"Garam, Gula, Lada=Merica, Bawang Putih, Bawang Merah, Cabai=Cabe",
"Kunyit, Jahe, Ketumbar, Lengkuas=Laos, Serai=Sereh, Kecap, Penyedap=Micin=MSG=Vetsin",
"Kemiri, Kencur, Daun Salam=Salam, Daun Jeruk, Pala, Cengkeh=Cengkih, Kayu Manis, Terasi, Jintan=Jinten, Asam Jawa=Asam, Gula Merah=Gula Jawa=Gula Aren, Saus Tiram, Cuka",
"Kapulaga, Bunga Lawang=Pekak, Adas, Temu Kunci=Kunci, Saffron=Safron, Vanili, Wijen, Daun Bawang, Kemangi, Bawang Bombai, Santan, Oregano, Petis, Daun Kunyit, Daun Pandan=Pandan, Temulawak, Kaldu, Ebi, Seledri, Jeruk Nipis, Jeruk Limau, Tauco",
"Andaliman, Kluwek=Keluak=Kluwak=Pucung, Asam Kandis, Kecombrang=Honje, Asam Gelugur, Cabai Jawa=Cabe Jawa, Bunga Pala=Fuli, Kemukus, Daun Kari, Kelabet=Klabet, Asam Sunti, Belimbing Wuluh, Secang, Mesoyi, Rosemary, Thyme, Biji Pala, Lempuyang, Kayu Secang, Bangle, Paprika Bubuk, Jeruk Purut, Kapulaga India"]},
{t:"Sebutkan jajanan pasar atau kue tradisional", j:[
"Klepon=Kelepon, Onde-Onde, Risol=Risoles, Lemper, Kue Lapis",
"Putu Ayu, Dadar Gulung, Nagasari, Serabi=Surabi, Pastel, Lumpia, Martabak, Kue Cucur, Bakpia, Kue Putu, Cenil, Getuk=Gethuk",
"Wajik, Bika Ambon, Lupis, Pukis, Kue Pancong, Kue Lumpur, Kue Sus, Kue Ape, Apem, Bolu Kukus, Talam, Arem-Arem, Combro, Misro, Semar Mendem, Kue Cubit, Dodol, Bugis, Carabikang, Odading, Cakwe, Pisang Goreng, Bakwan, Cireng, Kue Mangkok",
"Kue Ku=Kue Thok, Tiwul, Gatot, Jongkong, Rangi, Geplak, Grontol, Ketan, Kue Lekker=Leker, Ongol-Ongol, Kue Pepe, Jadah, Gemblong, Tahu Isi, Putu Mayang, Lopis, Sawut, Wingko=Wingko Babat, Pempek, Rengginang, Kue Satu, Nastar, Kembang Goyang, Es Cendol, Lapis Legit, Ketimus, Ali Agrem=Cincin, Bolu Gulung, Kroket",
"Clorot=Jelurut, Katirisala, Ledre, Sengkulun, Meniran, Kue Rambut, Utri, Lemet, Barongko, Bipang, Jalangkote, Madumongso, Yangko, Jaje Laklak=Laklak, Bibingka, Lamang=Lemang, Kipo, Gandasturi, Lapek Bugih, Biji Salak, Bikang, Sagon, Bagea, Lalampa, Timphan, Pinukuik, Cantik Manis, Hunkue, Rondo Royal, Klemben, Untir-Untir, Koci"]},
{t:"Sebutkan makanan berkuah khas Indonesia", j:[
"Bakso, Soto Ayam=Soto, Rawon, Sop Buntut=Sup Buntut, Opor Ayam=Opor",
"Sayur Asem, Mie Ayam=Bakmi Ayam, Soto Betawi, Soto Lamongan, Gulai=Gule, Coto Makassar, Seblak, Tongseng",
"Konro=Sop Konro, Sayur Lodeh, Tekwan, Soto Kudus, Soto Banjar, Sop=Sup, Lontong Sayur, Empal Gentong, Mie Kocok, Cuanki, Pempek, Mie Aceh, Soto Madura, Garang Asem, Soto Padang, Soto Medan, Laksa, Pindang, Sop Iga, Soto Mie, Semur",
"Papeda, Pallubasa, Brongkos, Model, Soto Bandung, Tengkleng, Sayur Bening, Bakwan Malang, Mie Celor, Lontong Balap, Lontong Cap Go Meh, Asam Padeh, Mangut, Ketupat Kandangan, Soto Sokaraja=Sroto, Gulai Kambing, Sop Kambing, Timlo, Kaledo, Sayur Nangka, Batagor Kuah, Selat Solo, Bubur Ayam, Gangan, Nasi Gandul, Sop Saudara, Kari Ayam, Ikan Kuah Kuning, Pindang Patin",
"Tinutuan=Bubur Manado, Lakso, Burgo, Celimpungan, Kuah Pliek U, Lempah Kuning, Binthe Biluhuta=Milu Siram, Kapurung, Sinonggi, Arsik, Nasi Lengko, Sayur Babanci, Woku Belanga, Soto Tauco, Kuah Beulangong, Tauto=Soto Pekalongan, Sayur Besan, Soto Kediri, Kupang Lontong=Lontong Kupang, Juhu Singkah, Tempoyak, Brengkes, Kuah Asam"]},
{t:"Sebutkan alat musik tradisional Indonesia", j:[
"Angklung, Gamelan, Suling=Seruling, Gendang=Kendang, Gong",
"Sasando, Tifa, Kolintang, Saron, Rebana, Kecapi",
"Bonang, Rebab, Gambang, Siter=Celempung, Calung, Bedug, Sape=Sampe, Kenong, Tehyan, Serunai, Talempong, Rindik, Gender, Slenthem",
"Demung, Kempul, Panting, Saluang, Gambus, Arumba, Karinding, Marwas, Kethuk, Ceng-Ceng, Tarompet=Terompet, Gondang, Serune Kalee, Rapai, Dol, Aramba, Tanjidor, Jengglong, Peking, Accordion=Akordeon, Pupuik, Kempyang, Reong, Gerantang, Biola",
"Popondi=Popondik, Pikon, Triton, Bangsi, Canang, Hasapi, Doli-Doli, Tarawangsa, Genggong, Ganda, Keso, Puik-Puik, Polopalo, Atowo, Floit, Kelintang, Garantung, Fuu, Jidor, Gandrang Bulo, Lalove, Geso-Geso, Heo, Foy Doa, Preret, Serunee, Celempong, Druri Dana, Kere-Kere Galang, Arababu, Bende, Taganing, Sulim, Kledi=Kadire, Japen, Dambus"]},
{t:"Sebutkan tari tradisional Indonesia", j:[
"Kecak, Saman, Jaipong=Jaipongan, Piring, Pendet",
"Reog=Reog Ponorogo, Topeng=Topeng Betawi, Barong, Legong, Tor-Tor, Serimpi=Srimpi, Remo, Gandrung, Merak, Payung",
"Bedhaya=Bedaya=Bedhaya Ketawang, Gambyong, Seudati, Kuda Lumping=Jaran Kepang=Jathilan, Zapin, Cakalele, Lilin, Yapong, Serampang Dua Belas, Baris, Janger, Indang, Yospan=Yosim Pancar, Gending Sriwijaya, Kipas, Panji Semirang, Bambu Gila, Sekapur Sirih, Ronggeng, Lengger",
"Hudoq, Kancet Papatai, Lenso, Trunajaya, Oleg Tamulilingan, Enggang, Tanggai, Ratoh Jaroe, Golek, Beksan, Pakarena, Poco-Poco, Sajojo, Caci, Gantar, Bosara, Cokek, Tayub, Maengket, Bidu, Selampit Delapan, Ondel-Ondel, Lawung, Melinting, Randai, Ratoeh Duek, Bondan, Rantak, Kabasaran, Rejang, Musyoh, Melemang, Pasambahan, Buyung",
"Dolalak, Gaba-Gaba, Mandau, Paraga, Lego-Lego, Sigeh Pengunten, Andun, Campak, Baksa Kembang, Radap Rahayu, Lumense, Dero, Lariangi, Saureka-Reka, Soya-Soya, Suanggi, Selamat Datang, Pattennung, Gantar Dayak, Giring-Giring, Monong, Magasa, Hedung, Ja'i, Kataga, Likok Pulo, Guel, Laweut, Hedo, Maena, Balumpa, Polopalo, Saronde, Dana-Dana, Torompio, Peule Cinde, Leleng, Jepen, Cangget, Wutukala, Rengganis"]},
{t:"Sebutkan candi di Indonesia", j:[
"Borobudur, Prambanan", "Mendut, Dieng, Sewu, Ratu Boko=Boko, Muara Takus",
"Pawon, Kalasan, Plaosan, Penataran=Panataran, Singosari=Singhasari, Cetho=Ceto, Sukuh, Arjuna, Muaro Jambi=Muara Jambi, Trowulan, Gedong Songo=Gedung Songo",
"Sambisari, Tikus, Bajang Ratu, Jago, Kidal, Jawi, Ijo, Cangkuang, Sari, Brahu, Gedong, Bima, Badut, Jabung, Barong, Lumbung, Bubrah, Gunung Wukir, Wringin Lawang, Simping, Ngawen, Sumberawan, Surowono, Rambut Monte, Batujaya",
"Morangan, Kedulan, Gebang, Bahal=Portibi, Tegowangi, Kethek, Asu, Lumbung Sengi, Pendem, Selogriyo, Agung, Banyunibo, Merak, Gunung Kawi, Cibuaya, Jiwa, Blandongan, Sojiwan, Abang, Kimpulan, Rimbi, Songgoriti, Sawentar, Kotes, Astano, Tinggi, Gumpung, Kedaton, Bumiayu, Srikandi, Puntadewa, Semar, Gatotkaca, Dwarawati, Pari, Sumur, Dermo, Kebo Ireng, Losari, Umbul, Kalicilik, Gayatri, Sanggrahan, Risan, Bojongmenje"]},
{t:"Sebutkan suku bangsa di Indonesia", j:[
"Jawa, Sunda, Batak, Betawi, Bali",
"Minang=Minangkabau, Madura, Bugis, Dayak, Asmat, Melayu, Aceh, Baduy=Badui",
"Toraja, Sasak, Banjar, Makassar=Makasar, Nias, Ambon, Tengger, Minahasa, Osing=Using, Dani, Papua, Banten, Cirebon, Batak Toba, Tionghoa",
"Mandar, Gayo, Mentawai, Kutai, Buton, Bajo=Bajau, Karo, Mandailing, Sumba, Sumbawa, Bima, Gorontalo, Flores, Lampung, Rejang, Kerinci, Anak Dalam=Kubu, Komering, Simalungun, Palembang, Sakai, Samin, Ternate, Rote, Timor, Manggarai, Amungme, Tolaki, Kaili, Sabu, Arab, Belitung",
"Korowai, Kamoro, Marind, Muyu, Mee, Biak, Sentani, Yali, Lani, Arfak, Dompu, Atoni=Dawan, Tetun, Lamaholot, Ende, Lio, Ngada, Sikka, Alor, Muna, Moronene, Mongondow, Sangir=Sangihe, Talaud, Pamona, Mori, Banggai, Wana, Kajang, Tidore, Tobelo, Nuaulu, Buru, Kei, Alas, Kluet, Singkil, Simeulue, Pakpak, Angkola, Talang Mamak, Ogan, Pasemah=Besemah, Serawai, Enggano, Iban, Kenyah, Kayan, Punan, Ngaju, Bahau, Benuaq, Paser, Tidung, Bulungan, Bawean, Naga, Wolio, Duano, Laut, Bangka"]},
{t:"Sebutkan pahlawan nasional Indonesia", j:[
"Soekarno=Sukarno=Bung Karno, Mohammad Hatta=Hatta=Bung Hatta=Moh Hatta, Kartini=RA Kartini, Diponegoro=Pangeran Diponegoro, Soedirman=Sudirman=Jenderal Sudirman",
"Pattimura=Kapitan Pattimura, Cut Nyak Dien=Cut Nyak Dhien, Bung Tomo=Sutomo, Ki Hajar Dewantara=Ki Hadjar Dewantara, Tuanku Imam Bonjol=Imam Bonjol, Ahmad Yani=Jenderal Ahmad Yani, Sultan Hasanuddin=Hasanuddin",
"Teuku Umar, Dewi Sartika, Cut Nyak Meutia=Cut Meutia, Sutan Sjahrir=Sjahrir=Syahrir, Tan Malaka, Sisingamangaraja XII=Sisingamangaraja, Ngurah Rai=I Gusti Ngurah Rai, Pierre Tendean, Sultan Agung, Pangeran Antasari=Antasari, HOS Cokroaminoto=Cokroaminoto=Tjokroaminoto, Hasyim Asyari=KH Hasyim Asyari, Ahmad Dahlan=KH Ahmad Dahlan, WR Supratman=Wage Rudolf Supratman, Fatmawati, Martha Christina Tiahahu=Martha Tiahahu, Soeharto=Suharto, Abdurrahman Wahid=Gus Dur",
"Oto Iskandar di Nata=Otto Iskandardinata, Djuanda=Juanda, Gatot Subroto, S Parman=Siswondo Parman, MT Haryono, Suprapto, DI Panjaitan, Sutoyo, Katamso, Karel Satsuit Tubun=KS Tubun, Adam Malik, Agus Salim=Haji Agus Salim, Dr Soetomo, Cipto Mangunkusumo, Untung Suropati, Sultan Ageng Tirtayasa, Mohammad Husni Thamrin=MH Thamrin, Wahid Hasyim, Buya Hamka=Hamka, Mohammad Natsir=Natsir, Sultan Iskandar Muda=Iskandar Muda, Adisucipto, Yos Sudarso, Slamet Riyadi, Ernest Douwes Dekker=Douwes Dekker=Danudirja Setiabudi, Mohammad Yamin, Marsinah, Frans Kaisiepo, Sam Ratulangi, Usman Janatin, Halim Perdanakusuma, Wahidin Sudirohusodo, Robert Wolter Mongisidi=Wolter Monginsidi, Hamengkubuwono IX, Supriyadi, Nyi Ageng Serang, Raden Intan, Cilik Riwut, Ahmad Subardjo",
"Opu Daeng Risaju, Rasuna Said=HR Rasuna Said, Maria Walanda Maramis=Maria Maramis, Nyai Ahmad Dahlan, Malahayati=Laksamana Malahayati, Silas Papare, Marthen Indey, Johannes Leimena, Nuku=Sultan Nuku, Teuku Nyak Arif, Tuanku Tambusai, Raja Ali Haji, Raja Haji Fisabilillah, Sultan Mahmud Badaruddin II=Mahmud Badaruddin, Nani Wartabone, Izaak Huru Doko, Kiras Bangun, Kusumah Atmaja, Iwa Kusumasumantri, Herman Johannes, Yohanes Ande Kala, Albertus Soegijapranata=Soegijapranata, John Lie, Andi Jemma, Pong Tiku, Ranggong Daeng Romo, Tirto Adhi Suryo, Roehana Koeddoes=Ruhana Kudus, Lafran Pane, Fakhruddin, Mas Mansur, Zainal Mustafa, Hazairin, Bagindo Aziz Chan, AA Maramis, Depati Amir, Sardjito, Ratu Kalinyamat, As'ad Syamsul Arifin, Abdul Muis, Suryopranoto, Alimin, Saharjo, Noer Ali, Ida Anak Agung Gde Agung, Wahab Hasbullah, Ismail Marzuki, Usmar Ismail, Sarwo Edhie Wibowo, Syaikhona Kholil"]},
{t:"Sebutkan permainan tradisional Indonesia", j:[
"Petak Umpet, Congklak=Dakon, Layangan=Layang-Layang, Kelereng=Gundu=Neker, Lompat Tali=Yeye",
"Engklek=Taplak Gunung=Sondah, Egrang, Gasing=Gangsing, Balap Karung, Bentengan=Benteng, Tarik Tambang, Bola Bekel=Bekel, Gobak Sodor=Galasin=Hadang",
"Panjat Pinang, Ular Naga, Cublak-Cublak Suweng, Balap Kerupuk=Makan Kerupuk, Ketapel=Plinteng, Bakiak=Terompah, Kucing-Kucingan, Petak Jongkok=Tap Jongkok, ABC Lima Dasar, Suit=Hompimpa, Galah Asin, Boi-Boian=Boy-Boyan, Masak-Masakan, Domikado, Ampar-Ampar Pisang, Rumah-Rumahan",
"Patil Lele=Gatrik=Benthik, Kasti, Bola Kasti, Jamuran, Meriam Bambu=Lodong, Pletokan=Tulup, Sepak Takraw=Sepak Raga, Cici Putri, Sedang Apa, Polisi Maling, Rangku Alu, Adu Kemiri, Kuda Bisik, Perang-Perangan, Pecah Piring, Dam-Daman, Mobil-Mobilan, Otok-Otok, Jala Ikan, Batu Lima, Pasaran, Injit-Injit Semut, Oray-Orayan, Adu Jangkrik, Kuda Pelepah Pisang, Balap Kelereng, Lompat Kodok",
"Sepak Tekong, Karapan Sapi, Megoak-Goakan, Pacu Jalur, Perepet Jengki, Bas-Basan, Macanan, Paraga, Kaki Anggo, Sumpitan, Logo, Balogo, Ma'gasing, Perisaian=Peresean, Pathol, Gebug Ende, Cak Bur, Lompat Batu, Maccukke, Mallogo, Endog-Endogan, Slepdur, Setatak, Egrang Batok, Tejo, Dengklek, Geulayang Tunang, Wayang Suket"]},
{t:"Sebutkan senjata tradisional Indonesia", j:[
"Keris, Celurit=Clurit, Golok, Tombak, Bambu Runcing",
"Rencong, Kujang, Mandau, Badik, Panah=Busur, Parang",
"Pedang, Sumpit=Sipet, Belati, Kerambit=Karambit, Trisula, Pisau Belati Papua=Pisau Belati, Tameng=Perisai, Parang Salawaki=Salawaki, Bedog, Kapak, Ketapel, Sabit=Arit",
"Siwar, Terapang, Sundu, Piso Surit, Tumbuk Lada, Piso Gaja Dompak=Gajah Dompak, Peda, Wedhung, Klewang=Kelewang, Pasatimpo, Beladau, Kudi, Sampari, Balato, Dohong, Cambuk, Gada, Cundrik, Bendo",
"Karih, Ruduih, Badau, Keris Siginjai=Siginjai, Lonjo, Kandik, Taji, Tiuk, Tulup, Sundrik, Skin, Pemuras, Bujak, Serampang, Sadeueb, Baliung, Congkrang, Patitik, Alamang, Sumpitan, Wamilo, Aliwao, Peda Sangihe, Bandring, Todak, Cemeti, Piarit, Pecut, Jambia, Guma, Kanta, Hembola, Tebeng, Lading, Payan, Duhung"]},
{t:"Sebutkan jenis ikan", j:[
"Lele, Gurame=Gurami, Nila, Tongkol, Hiu, Bandeng",
"Tuna, Salmon, Mujair, Teri, Cupang, Ikan Mas, Kakap, Patin, Koi, Koki=Mas Koki",
"Kembung, Gabus, Bawal, Pari, Tenggiri, Kerapu, Cakalang, Arwana, Belut, Sarden, Piranha, Layur, Sapu-Sapu, Badut=Nemo, Guppy=Gupi, Toman, Buntal, Louhan, Baronang, Makarel",
"Selar, Layang, Dori, Kuda Laut, Betutu, Tawes, Wader, Nilem, Sepat, Barakuda, Marlin, Kuwe, Ekor Kuning, Ikan Sebelah, Betok, Baung, Bilih, Cucut, Jelawat, Belida, Molly, Manfish, Discus, Oscar, Tilapia, Sidat, Halibut, Kod=Cod, Trout, Pogot, Lemuru, Terbang, Layaran, Todak, Ekor Pedang, Komet, Julung-Julung, Cere, Aligator, Mola-Mola, Pelangi, Lepu, Remora, Kakatua, Sumatra, Neon Tetra=Tetra",
"Coelacanth=Raja Laut, Napoleon, Gulamah, Kurisi, Manyung, Peperek=Petek=Pepetek, Beloso, Swanggi, Kuniran, Seluang, Tapah, Semah, Botia, Tambakan, Hampala, Mahseer, Torsoro, Tembang, Belanak, Gelodok=Tembakul, Senangin, Sebarau, Lais, Lundu, Dewa, Kancra, Paray, Lalawak, Beunteur, Capungan Banggai, Gindara, Lencam, Biji Nangka, Kapas-Kapas, Alu-Alu, Cendro, Moa, Sturgeon, Herring=Haring, Sungut Ganda, Keting, Uceng, Gabus Sentani, Kuro, Cobia, Lemadang, Talang-Talang, Kiper, Pasir, Lele Dumbo"]},
{t:"Sebutkan jenis burung", j:[
"Merpati=Dara, Elang, Kakaktua=Kakatua, Beo, Burung Hantu, Gagak, Gereja=Pipit",
"Cenderawasih, Merak, Lovebird, Kenari, Rajawali, Nuri, Murai=Murai Batu, Unta, Perkutut, Garuda=Elang Jawa, Jalak, Parkit",
"Kutilang, Bangau, Rangkong=Enggang, Pinguin=Penguin, Flamingo, Puyuh, Cucak Rowo=Cucak Rawa, Kolibri, Pelatuk, Camar, Walet, Cucak Ijo=Cucak Hijau, Kasuari, Jalak Bali, Kacer, Pelikan, Pleci, Ayam, Bebek, Angsa, Tekukur, Kepodang",
"Maleo, Trucukan, Anis Merah=Anis, Cendet=Pentet, Kuntul, Raja Udang, Prenjak=Ciblek, Bondol, Emprit, Emu, Kiwi, Falkon=Alap-Alap, Nasar=Bangkai, Tledekan, Decu, Kolibri Ninja, Kuau, Kedasih, Bubut, Gelatik, Blekok, Condor=Kondor, Layang-Layang, Albatros, Jalak Suren, Srigunting, Manyar, Kalkun, Sriti, Branjangan, Finch, Mambruk, Serak, Celepuk, Robin, Macaw, Ibis, Kapinis, Tengkek",
"Trinil, Junai, Punai, Pergam, Serindit, Betet, Mandar, Pecuk, Dodo, Cabak, Paok, Sikatan, Cikrak, Takur, Cekakak, Sempidan, Tohtor, Wiwik, Kareo, Gosong, Kirik-Kirik, Luntur, Ayam Hutan, Shoebill, Toucan=Tukan, Kakapo, Cerek, Dara Laut, Cikalang, Cica Daun, Sepah, Munguk, Ayam-Ayaman, Belibis, Kowak, Isap Madu=Pengisap Madu, Cinenen, Kekep, Undan, Pelanduk, Poksai, Wambi, Elang Bondol, Puffin, Burung Sekretaris, Kookaburra, Delimukan, Walik, Kancilan, Gemak, Julang, Kangkareng, Tepus, Tangkar, Opior"]},
{t:"Sebutkan danau atau telaga di Indonesia", j:[
"Toba", "Kelimutu, Singkarak, Maninjau, Batur, Sentani, Ranu Kumbolo",
"Poso, Beratan=Bratan, Telaga Warna, Sarangan, Situ Patenggang=Patenggang, Segara Anak=Segara Anakan, Tondano, Tempe, Ranau, Kerinci, Rawa Pening, Laut Tawar=Lut Tawar",
"Buyan, Tamblingan, Matano, Towuti, Kawah Putih, Ngebel, Limboto, Situ Gintung, Diatas, Dibawah, Jempang, Semayang, Melintang, Paniai, Kakaban, Linow, Gunung Tujuh, Situ Gede, Sentarum, Kaolin, Labuan Cermin, Situ Cileunca, Ranu Pane=Ranu Pani, Ranu Regulo, Telaga Menjer=Menjer, Situ Bagendit=Bagendit, Kawah Ijen, Sunter, Situ Cangkuang, Dendam Tak Sudah",
"Habema, Ayamaru, Mahalona, Lindu, Talang, Ranu Klakah, Ranu Grati, Situ Lengkong=Panjalu, Sano Nggoang, Satonda, Lebar Tebat, Tigi, Yamur, Anggi, Tolire, Galela, Duma, Ranamese, Rana, Sidenreng, Mooat, Napabale, Weekuri, Teluk Gelam, Aneuk Laot, Sipinggan, Siais, Rayo, Kaca, Ulak Lia, Lau Kawar, Asmara, Uter, Tasikardi, Biru, Kastoba, Love, Ubalan, Cebong, Merdada, Pengilon"]},
{t:"Sebutkan orang yang pernah menjadi presiden atau wakil presiden RI", j:[
"Soekarno=Sukarno=Bung Karno, Joko Widodo=Jokowi, Prabowo Subianto=Prabowo, Soeharto=Suharto, Susilo Bambang Yudhoyono=SBY=Yudhoyono",
"BJ Habibie=Habibie, Megawati Soekarnoputri=Megawati=Mega, Abdurrahman Wahid=Gus Dur, Mohammad Hatta=Hatta=Bung Hatta=Moh Hatta, Jusuf Kalla=JK, Gibran Rakabuming Raka=Gibran",
"Ma'ruf Amin=KH Maruf Amin, Boediono=Budiono",
"Try Sutrisno, Adam Malik, Hamzah Haz, Hamengkubuwono IX=Hamengkubuwana IX=Sultan Hamengkubuwono IX",
"Umar Wirahadikusumah=Umar Wirahadikusuma, Sudharmono=Soedharmono"]}
];
if (typeof module !== "undefined") module.exports = { SOAL };
