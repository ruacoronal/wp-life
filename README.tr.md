<h1>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img src="docs/logo.svg" height="56" alt="WP LIFE">
</picture>
</h1>

[English](README.md)

WhatsApp Web'e çoklu hesap, sesi yazıya dökme, görevler ve sohbet kilidi ekleyen Chrome eklentisi. Yapay zekâ araçları kendi bilgisayarında çalışır.

<p>
  <img src="docs/today.png" width="270" alt="Cevap bekleyen sohbetleri gösteren Bugün paneli">
  <img src="docs/tasks.png" width="270" alt="Takvimli Görevler paneli">
  <img src="docs/chat.png" width="270" alt="Notlar ve yapay zekâ araçları olan Sohbet paneli">
</p>

> WP LIFE bağımsız bir projedir; WhatsApp ya da Meta ile bağlantısı yoktur. WhatsApp dışarıdan eklentileri desteklemez, kullanmanın riski sana aittir.

## Ne yapar

- **Hesaplar:** İstediğin kadar WhatsApp hesabını, her birini kendi sekmesinde ve kendi oturumuyla açar.
- **Ses ve metin:** Sesli mesajı yazıya döker, konuşarak yazdırır, yazım düzeltir, çevirir, cevap önerir, sohbeti özetler.
- **Kilit ve gizlilik:** Tek sohbeti ya da bütün ekranı kilitler, mesajları bulanıklaştırır, sessiz saatler ayarlar.
- **Günlük araçlar:** Takvimli görevler, cevap bekleyenler, sohbet notları, hızlı yanıtlar, arama, PDF ve numarayı kaydetmeden yazma.
- **Göndermek sende:** Zamanlı mesajlar ve öneriler kutuya yazılır. Hiçbir şey kendiliğinden gitmez.

## Kurulum

1. Bu depoyu indir (**Code → Download ZIP**) ve klasöre çıkar.
2. `chrome://extensions` sayfasını aç, **Geliştirici modu**'nu aç.
3. **Paketlenmemiş öğe yükle**'ye bas ve içinde `manifest.json` olan klasörü seç.
4. [web.whatsapp.com](https://web.whatsapp.com/) adresini aç. WP LIFE çubuğu üstte durur.

Chrome 125 ya da üstü gerekir. Modeller ilk kullanımda, sen izin verince iner: ses için 564 MB, metin araçları için 3,1 GB. Metin araçları WebGPU destekleyen bir ekran kartı ister. Yoksa sesler daha küçük ve daha az doğru bir modelle (77 MB) yazıya dökülür.

## Durum

Hesap ayrımı WhatsApp'ın gerçek giriş sayfasında denendi. Sohbet araçları taklit bir sayfada denendi; bir WhatsApp güncellemesi onları bozabilir. Bir araç çalışmazsa bakılacak dosya `cekirdek/kopru.js`. Lütfen bildirim aç.

## Geliştirme

Derleme adımı yok: dosyayı değiştir, eklentiyi ve WhatsApp sekmesini yenile. Komutlar ve klasör düzeni [İngilizce README](README.md#development)'de.

## Lisans

[MIT](LICENSE). Yazı tipleri, ikonlar ve kitaplıkların lisansları [THIRD_PARTY.md](THIRD_PARTY.md) dosyasında. Ayrıca bak: [PRIVACY.md](PRIVACY.md).
