// Mercusuar Terakhir — 60 kartu (30 common / 20 uncommon / 10 rare) + 10 relic
(function () {
  'use strict';
  window.MT = window.MT || {};
  function c(id, name, cost, suit, rarity, type, target, text, fx) {
    return { id: id, name: name, cost: cost, suit: suit, rarity: rarity, type: type, target: target, text: text, fx: fx };
  }
  MT.cards = [
    // ---------- COMMON (30) ----------
    c('pukul_dayung','Pukul Dayung',1,'Api','common','Serangan','enemy','Deal 6 damage.',{dmg:6}),
    c('senter_kuningan','Senter Kuningan',1,'Cahaya','common','Serangan','enemy','Deal 4 damage. +1 Cahaya.',{dmg:4,light:1}),
    c('tahan_pintu','Tahan Pintu',1,'Kaca','common','Keterampilan','self','Dapatkan 5 Block.',{block:5}),
    c('nyalakan_sumbu','Nyalakan Sumbu',0,'Api','common','Keterampilan','self','+2 Cahaya.',{light:2}),
    c('isi_minyak','Isi Minyak',1,'Cahaya','common','Keterampilan','self','+3 Cahaya.',{light:3}),
    c('lempar_jaring','Lempar Jaring',1,'Badai','common','Serangan','enemy','Deal 3 damage. Terapkan 1 Lemah.',{dmg:3,weak:1}),
    c('tendang_barel','Tendang Barel',1,'Api','common','Serangan','enemy','Deal 7 damage. Kamu kehilangan 2 HP.',{dmg:7,selfDmg:2}),
    c('perisai_karang','Perisai Karang',1,'Kaca','common','Keterampilan','self','Dapatkan 7 Block.',{block:7}),
    c('hembus_badai','Hembus Badai',1,'Badai','common','Serangan','all','Deal 4 damage ke SEMUA musuh.',{dmg:4}),
    c('sorot_pendek','Sorot Pendek',1,'Cahaya','common','Serangan','enemy','Beam: deal 3 + 1 per Cahaya damage.',{dmg:3,beam:1}),
    c('minyak_tumpah','Minyak Tumpah',1,'Api','common','Keterampilan','self','+1 Cahaya. Tarik 1 kartu.',{light:1,draw:1}),
    c('langkah_pelan','Langkah Pelan',0,'Badai','common','Keterampilan','self','Tarik 1 kartu.',{draw:1}),
    c('pecahan_lensa','Pecahan Lensa',1,'Kaca','common','Serangan','enemy','Deal 7 damage.',{dmg:7}),
    c('jaga_ambang','Jaga Ambang',1,'Kaca','common','Keterampilan','self','Dapatkan 4 Block. Tarik 1 kartu.',{block:4,draw:1}),
    c('bara_kecil','Bara Kecil',0,'Api','common','Serangan','enemy','Deal 3 damage. +1 Cahaya.',{dmg:3,light:1}),
    c('lilin_penjaga','Lilin Penjaga',1,'Cahaya','common','Keterampilan','self','+2 Cahaya. Dapatkan 3 Block.',{light:2,block:3}),
    c('angin_barat','Angin Barat',1,'Badai','common','Serangan','enemy','Deal 5 damage. Terapkan 1 Rentan.',{dmg:5,vuln:1}),
    c('cermin_saku','Cermin Saku',1,'Kaca','common','Keterampilan','self','Dapatkan 3 Block. +2 Cahaya.',{block:3,light:2}),
    c('kapak_pemadam','Kapak Pemadam',2,'Api','common','Serangan','enemy','Deal 11 damage.',{dmg:11}),
    c('kilat_jauh','Kilat Jauh',1,'Badai','common','Serangan','enemy','Deal 4 damage. Tarik 1 kartu.',{dmg:4,draw:1}),
    c('tabir_kabut','Tabir Kabut',1,'Badai','common','Keterampilan','self','Dapatkan 6 Block.',{block:6}),
    c('fokus_lensa','Fokus Lensa',2,'Cahaya','common','Serangan','enemy','Beam: deal 6 + 1 per Cahaya damage.',{dmg:6,beam:1}),
    c('sumbu_panjang','Sumbu Panjang',1,'Api','common','Keterampilan','self','+4 Cahaya. Exhaust.',{light:4,exhaust:1}),
    c('kaca_tebal','Kaca Tebal',2,'Kaca','common','Keterampilan','self','Dapatkan 11 Block.',{block:11}),
    c('ombak_pukul','Ombak Pukul',2,'Badai','common','Serangan','enemy','Deal 9 damage. Dapatkan 3 Block.',{dmg:9,block:3}),
    c('pijar_redup','Pijar Redup',0,'Cahaya','common','Keterampilan','self','+1 Cahaya. Tarik 1 kartu. Exhaust.',{light:1,draw:1,exhaust:1}),
    c('bara_menara','Bara Menara',1,'Api','common','Serangan','enemy','Deal 3 damage 2 kali.',{dmg:3,hits:2}),
    c('serpih_bening','Serpih Bening',0,'Kaca','common','Serangan','enemy','Deal 4 damage.',{dmg:4}),
    c('napas_badai','Napas Badai',1,'Badai','common','Keterampilan','self','+1 Energi. Tarik 1 kartu. Exhaust.',{energy:1,draw:1,exhaust:1}),
    c('lentera_gantung','Lentera Gantung',1,'Cahaya','common','Keterampilan','self','Dapatkan 4 Block. +1 Cahaya.',{block:4,light:1}),
    // ---------- UNCOMMON (20) ----------
    c('sembur_api','Sembur Api',2,'Api','uncommon','Serangan','all','Deal 8 damage ke SEMUA musuh.',{dmg:8}),
    c('sinar_penembus','Sinar Penembus',2,'Cahaya','uncommon','Serangan','enemy','Beam: deal 8 + 1 per Cahaya damage.',{dmg:8,beam:1}),
    c('benteng_kaca','Benteng Kaca',2,'Kaca','uncommon','Keterampilan','self','Dapatkan 14 Block.',{block:14}),
    c('pusaran_arus','Pusaran Arus',2,'Badai','uncommon','Serangan','enemy','Deal 7 damage. Tarik 2 kartu.',{dmg:7,draw:2}),
    c('minyak_paus','Minyak Paus',2,'Api','uncommon','Kekuatan','self','Dapatkan 2 Kekuatan (selama combat ini).',{strength:2}),
    c('mata_lensa','Mata Lensa',1,'Cahaya','uncommon','Keterampilan','self','Tarik 2 kartu. +1 Cahaya.',{draw:2,light:1}),
    c('siklon_saku','Siklon Saku',2,'Badai','uncommon','Serangan','all','Deal 6 damage ke SEMUA musuh. Terapkan 1 Lemah ke semua.',{dmg:6,weak:1}),
    c('prisma_retak','Prisma Retak',1,'Kaca','uncommon','Serangan','enemy','Deal 6 damage. Terapkan 2 Rentan.',{dmg:6,vuln:2}),
    c('obor_badai','Obor Badai',1,'Api','uncommon','Serangan','enemy','Deal 8 damage. +1 Cahaya.',{dmg:8,light:1}),
    c('berkas_ganda','Berkas Ganda',2,'Cahaya','uncommon','Serangan','enemy','Deal 4 damage 2 kali. +1 Cahaya.',{dmg:4,hits:2,light:1}),
    c('dinding_ombak','Dinding Ombak',1,'Badai','uncommon','Keterampilan','self','Dapatkan 8 Block.',{block:8}),
    c('kaca_pantul','Kaca Pantul',1,'Kaca','uncommon','Kekuatan','self','Dapatkan 5 Block dan 1 Kekuatan.',{block:5,strength:1}),
    c('bara_abadi','Bara Abadi',1,'Api','uncommon','Kekuatan','self','+2 Cahaya. Dapatkan 1 Kekuatan.',{light:2,strength:1}),
    c('cahaya_pandu','Cahaya Pandu',0,'Cahaya','uncommon','Keterampilan','self','+3 Cahaya. Exhaust.',{light:3,exhaust:1}),
    c('petir_rantai','Petir Rantai',2,'Badai','uncommon','Serangan','enemy','Deal 10 damage. Terapkan 1 Rentan.',{dmg:10,vuln:1}),
    c('lensa_besar','Lensa Besar',3,'Kaca','uncommon','Serangan','enemy','Deal 16 damage.',{dmg:16}),
    c('api_sinyal','Api Sinyal',1,'Api','uncommon','Serangan','all','Deal 5 damage ke SEMUA musuh. +2 Cahaya.',{dmg:5,light:2}),
    c('sorot_buta','Sorot Buta',1,'Cahaya','uncommon','Serangan','enemy','Deal 3 damage. Terapkan 2 Lemah.',{dmg:3,weak:2}),
    c('langkah_kabut','Langkah Kabut',0,'Badai','uncommon','Keterampilan','self','Dapatkan 4 Block. Tarik 1 kartu. Exhaust.',{block:4,draw:1,exhaust:1}),
    c('ruang_kaca','Ruang Kaca',2,'Kaca','uncommon','Keterampilan','self','Dapatkan 10 Block. Pulihkan 3 HP.',{block:10,heal:3}),
    // ---------- RARE (10) ----------
    c('ledakan_lampu','Ledakan Lampu',3,'Api','rare','Serangan','all','Deal 18 damage ke SEMUA musuh. +3 Cahaya.',{dmg:18,light:3}),
    c('berkas_fresnel','Berkas Fresnel',3,'Cahaya','rare','Serangan','enemy','Beam: deal 10 + 2 per Cahaya damage.',{dmg:10,beam:2}),
    c('badai_seratus','Badai Seratus Tahun',3,'Badai','rare','Serangan','all','Deal 12 damage ke SEMUA musuh. Terapkan 2 Lemah ke semua.',{dmg:12,weak:2}),
    c('menara_kaca','Menara Kaca',3,'Kaca','rare','Kekuatan','self','Dapatkan 20 Block dan 2 Kekuatan.',{block:20,strength:2}),
    c('jantung_api','Jantung Api',2,'Api','rare','Kekuatan','self','Dapatkan 3 Kekuatan. +3 Cahaya.',{strength:3,light:3}),
    c('matahari_kecil','Matahari Kecil',2,'Cahaya','rare','Keterampilan','self','+6 Cahaya. Tarik 2 kartu.',{light:6,draw:2}),
    c('mata_topan','Mata Topan',2,'Badai','rare','Serangan','enemy','Deal 8 damage 3 kali.',{dmg:8,hits:3}),
    c('cermin_seribu','Cermin Seribu',2,'Kaca','rare','Serangan','enemy','Deal 7 damage 2 kali. Terapkan 2 Rentan.',{dmg:7,hits:2,vuln:2}),
    c('api_terakhir','Api Terakhir',1,'Api','rare','Serangan','enemy','Deal 14 damage. Kamu kehilangan 4 HP. Exhaust.',{dmg:14,selfDmg:4,exhaust:1}),
    c('cahaya_pulau','Cahaya Pulau',2,'Cahaya','rare','Keterampilan','self','Pulihkan 12 HP. +4 Cahaya.',{heal:12,light:4})
  ];
  MT.cardById = function (id) {
    for (var i = 0; i < MT.cards.length; i++) if (MT.cards[i].id === id) return MT.cards[i];
    return MT.cards[0];
  };
  MT.relics = [
    { id:'lensa_cadangan', name:'Lensa Cadangan', icon:'◎', text:'Awal setiap combat: +2 Cahaya.' },
    { id:'sumbu_baja', name:'Sumbu Baja', icon:'♨', text:'Turn pertama setiap combat: +1 Energi.' },
    { id:'termos_kopi', name:'Termos Kopi', icon:'☕', text:'Setelah menang combat: pulihkan 4 HP.' },
    { id:'sarung_besi', name:'Sarung Tangan Besi', icon:'✊', text:'Awal setiap combat: +1 Kekuatan.' },
    { id:'buku_catatan', name:'Buku Catatan Penjaga', icon:'▤', text:'Turn pertama: tarik 1 kartu tambahan.' },
    { id:'jangkar_kecil', name:'Jangkar Kecil', icon:'⚓', text:'Awal setiap combat: 6 Block.' },
    { id:'koin_kapal', name:'Koin Kapal Karam', icon:'◉', text:'Emas dari combat +25%.' },
    { id:'penangkal_kabut', name:'Penangkal Kabut', icon:'≋', text:'Kabut pertama yang akan naik tiap combat dicegah.' },
    { id:'prisma_tajam', name:'Prisma Tajam', icon:'△', text:'Kartu Beam deal +1 damage per Cahaya tambahan.' },
    { id:'cangkir_kaca', name:'Cangkir Kaca', icon:'◇', text:'Kartu Kaca pertama tiap turn: pulihkan 1 HP.' }
  ];
  MT.relicById = function (id) {
    for (var i = 0; i < MT.relics.length; i++) if (MT.relics[i].id === id) return MT.relics[i];
    return MT.relics[0];
  };
  MT.rarityCounts = function () {
    var counts = { common: 0, uncommon: 0, rare: 0 };
    MT.cards.forEach(function (cd) { counts[cd.rarity]++; });
    return counts;
  };
})();
