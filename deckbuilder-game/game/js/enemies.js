// Mercusuar Terakhir — 12 musuh + 3 boss = 15 foe
(function () {
  'use strict';
  window.MT = window.MT || {};
  function e(id,name,hp,act,boss,elite,icon,desc,patterns){
    return {id:id,name:name,hp:hp,act:act,boss:!!boss,elite:!!elite,icon:icon,desc:desc,patterns:patterns};
  }
  function p(type,value,label){ return {type:type,value:value,label:label}; }
  MT.enemies = [
    // Act I — Dermaga
    e('kepiting_kabut','Kepiting Kabut',28,1,false,false,'🦀','Capitnya berbunyi seperti lonceng kapal yang tenggelam.',
      [p('attack',6,'Capit 6'),p('block',6,'Cangkang +6 Block'),p('attack',8,'Capit Keras 8')]),
    e('nelayan_hanyut','Nelayan Hanyut',34,1,false,false,'🧟','Ia masih menunggu pasang yang tidak pernah datang.',
      [p('attack',7,'Dayung Patah 7'),p('debuff',1,'Tatapan Kosong: 1 Lemah'),p('attack',9,'Seret ke Air 9')]),
    e('burung_camar_buta','Camar Buta',24,1,false,false,'🕊','Matanya putih susu; ia terbang menuju cahaya apa pun.',
      [p('attack',5,'Sambar 5'),p('attack',5,'Sambar 5'),p('buff',1,'Jerit: +1 Kekuatan')]),
    e('penjaga_jaring','Penjaga Jaring',52,1,false,true,'🕸','Elite. Jaringnya menangkap kapal — dan penjaga mercusuar.',
      [p('attack',9,'Tarik Jaring 9'),p('block',10,'Anyam +10 Block'),p('attack',12,'Hempas Karang 12')]),
    e('kapten_karam','Kapten Karam',78,1,true,false,'⚓','BOSS Dermaga. Kapalnya karam 40 tahun lalu. Ia belum terima.',
      [p('attack',10,'Pedang Berkarat 10'),p('summon',1,'Panggil Awak Hanyut'),p('attack',14,'Tembak Meriam 14'),p('buff',2,'Perintah Terakhir: +2 Kekuatan')]),
    // Act II — Tangga Kabut
    e('bayang_tangga','Bayang Tangga',42,2,false,false,'👤','Selalu satu anak tangga di belakangmu. Selalu.',
      [p('attack',9,'Tangan Dingin 9'),p('debuff',1,'Bisik Kabut: 1 Lemah'),p('attack',11,'Dorong Turun 11')]),
    e('lumut_hidup','Lumut Hidup',48,2,false,false,'🌿','Tumbuh di dinding tangga, lapar akan minyak lampu.',
      [p('block',9,'Menebal +9 Block'),p('attack',8,'Sulur 8'),p('buff',1,'Berakar: +1 Kekuatan')]),
    e('penjaga_lonceng','Penjaga Lonceng',44,2,false,false,'🔔','Lonceng kabutnya berbunyi tanpa dipukul siapa pun.',
      [p('attack',8,'Dentum 8'),p('attack',12,'Dentum Besar 12'),p('debuff',1,'Gema: 1 Lemah')]),
    e('istri_penjaga','Istri Penjaga Lama',72,2,false,true,'👵','Elite. Ia menjaga tangga ini jauh sebelum kamu lahir.',
      [p('attack',11,'Tongkat Besi 11'),p('block',12,'Berdiri Tegak +12 Block'),p('attack',15,'Usir Penyusup 15')]),
    e('kabut_berwajah','Kabut Berwajah',105,2,true,false,'🌫','BOSS Tangga Kabut. Wajahnya berubah jadi semua yang hilang di laut.',
      [p('attack',12,'Tangan Kabut 12'),p('debuff',2,'Mata Seribu: 2 Lemah'),p('attack',16,'Telan Cahaya 16'),p('block',14,'Memadat +14 Block')]),
    // Act III — Ruang Lampu
    e('ngengat_raksasa','Ngengat Raksasa',52,3,false,false,'🦋','Sayapnya sebesar pintu. Ia datang untuk lampumu.',
      [p('attack',11,'Kepak 11'),p('attack',11,'Kepak 11'),p('buff',2,'Serbuk Sayap: +2 Kekuatan')]),
    e('kaca_berjalan','Kaca Berjalan',58,3,false,false,'🪞','Serpihan lensa lama yang belajar berjalan dan membenci cahaya baru.',
      [p('block',12,'Susun Serpih +12 Block'),p('attack',13,'Iris 13'),p('attack',10,'Pantulan 10')]),
    e('penjaga_pertama','Penjaga Pertama',64,3,false,false,'🕯','Penjaga mercusuar pertama, 1823. Ia tidak pernah pensiun.',
      [p('attack',12,'Kunci Besi 12'),p('buff',2,'Sumpah Lama: +2 Kekuatan'),p('attack',16,'Giliran Terakhir 16')]),
    e('mata_badai','Mata Badai',95,3,false,true,'🌀','Elite. Tenang di tengah, menghancurkan di tepi.',
      [p('attack',14,'Pusaran 14'),p('attack',9,'Hujan Jarum 9'),p('attack',18,'Dinding Badai 18')]),
    e('yang_memadamkan','Yang Memadamkan',140,3,true,false,'🌑','BOSS Ruang Lampu. Ia bukan melawan cahayamu — ia menunggu kamu lelah.',
      [p('attack',14,'Jari Gelap 14'),p('summon',1,'Panggil Ngengat'),p('debuff',2,'Hembus Sumbu: 2 Lemah'),p('attack',20,'Padamkan 20'),p('buff',2,'Semakin Gelap: +2 Kekuatan')])
  ];
  MT.enemyById = function (id) {
    for (var i = 0; i < MT.enemies.length; i++) if (MT.enemies[i].id === id) return MT.enemies[i];
    return MT.enemies[0];
  };
  MT.bossOfAct = function (act) {
    return MT.enemies.filter(function (en) { return en.act === act && en.boss; })[0];
  };
})();
