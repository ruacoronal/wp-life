// Arayüz dili. Türkçe metin anahtardır; öbür diller SOZLUK'ta durur. Yeni dil: SOZLUK'a bölüm, DILLER'e satır, _locales'e klasör.
// {0} değeri yazar; {0|post|posts} değere göre tekil ya da çoğul sözcüğü seçer.
(() => {
  'use strict';
  const SOZLUK = {
    en: {
      // çubuk ve hesaplar
      Hesap: 'Account', 'Hesap {0}': 'Account {0}', Hesaplar: 'Accounts', 'Okunmamış sohbet': 'Unread chats', 'Bu hesabı düzenle': 'Edit this account', 'Yeni hesap': 'New account',
      'Gizlilik modu (Alt+G)': 'Privacy mode (Alt+G)', 'Ekranı kilitle (Alt+L)': 'Lock the screen (Alt+L)', 'Araçlar (Alt+B)': 'Tools (Alt+B)', 'Hesap adı': 'Account name', 'Hesabı düzenle': 'Edit account',
      Kaydet: 'Save', Vazgeç: 'Cancel', 'Diğer hesaplar': 'Other accounts', '{0} hesabını kaldır': 'Remove {0}', 'Bu hesabı kaldırmak için başka bir hesabın sekmesine geç.': 'To remove this account, switch to another account’s tab.',
      '{0} kaldırılsın mı?': 'Remove {0}?', 'Bu hesabın bu bilgisayardaki oturumu ve mesaj kopyası silinir. Geri alınamaz.': 'This deletes the account’s sign-in and message copy on this computer. It can’t be undone.',
      'Telefondaki mesajlara dokunulmaz. Telefonda Bağlı cihazlar listesinden de çıkar.': 'Messages on your phone are not touched. Also remove it from Linked devices on your phone.',
      Kaldır: 'Remove', 'Hesap verisi silinemedi, tekrar dene.': 'Could not delete the account data. Try again.', '{0} kaldırıldı': '{0} removed',
      // ortak
      'Eklenti yenilendi. Devam etmek için bu sayfayı da yenile.': 'The extension was updated. Reload this page to continue.', 'Eklenti yenilendi, sayfayı da yenile.': 'The extension was updated. Reload the page.',
      'WhatsApp yanıt vermedi': 'WhatsApp did not respond', 'Bir şey ters gitti.': 'Something went wrong.', bugün: 'today', yarın: 'tomorrow', dün: 'yesterday',
      '{0} dakika oldu': '{0} {0|minute|minutes} ago', '{0} saat oldu': '{0} {0|hour|hours} ago', '{0} gün oldu': '{0} {0|day|days} ago', Kopyalandı: 'Copied',
      // panel
      Araçlar: 'Tools', Bugün: 'Today', Görevler: 'Tasks', 'Bu sohbet': 'This chat', 'Hızlı yanıtlar': 'Quick replies', Ara: 'Search', Ayarlar: 'Settings', Bakılıyor: 'Checking',
      '{0} tamamlandı': 'Mark {0} as done', 'Sohbete git': 'Go to chat', 'Görevi sil': 'Delete task', 'Telefon numarası': 'Phone number', '0532 123 45 67': '+44 7700 900123', 'Numara eksik görünüyor': 'The number looks incomplete',
      'Ülke koduyla yaz, örneğin +44': 'Start with the country code, for example +44',
      'Bugüne görev yok.': 'No tasks for today.', 'Cevap bekleyenler': 'Waiting for your reply', Okunmamış: 'Unread', 'Kaydetmeden yaz': 'Message without saving', 'Sohbeti aç': 'Open chat',
      'WhatsApp oturumu açılınca burada görünür.': 'Shown here once you are signed in to WhatsApp.', 'Cevap gerekmiyor': 'No reply needed', 'Kimse senden cevap beklemiyor.': 'Nobody is waiting for your reply.',
      'Kilitli sohbet': 'Locked chat', '{0} mesaj': '{0} {0|message|messages}', 'Okunmamış mesaj yok.': 'No unread messages.',
      'Yeni görev, örneğin: yarın 9’da Ali’yi ara': 'New task, for example: call Alex tomorrow at 9', 'Yeni görev': 'New task', Pt: 'Mo', Sa: 'Tu', Ça: 'We', Pe: 'Th', Cu: 'Fr', Ct: 'Sa', Pz: 'Su',
      'Bu güne görev yok.': 'No tasks for this day.', 'Açık görev yok.': 'No open tasks.', 'Önceki ay': 'Previous month', 'Sonraki ay': 'Next month', Tamamlananlar: 'Done',
      'Soldan bir sohbet açınca notların ve araçları burada görünür.': 'Open a chat on the left to see its notes and tools here.', 'Şifreyi girince görünür.': 'Shown after you enter the password.',
      'Bu kişi ya da grup için not': 'Note about this person or group', Not: 'Note', 'Etiketler, virgülle ayır': 'Tags, separated by commas', Etiketler: 'Tags', 'Kaç mesaj': 'How many messages',
      'Son {0} mesaj': 'Last {0} messages', 'Mesajlar okunuyor': 'Reading messages', Fotoğraf: 'Photo', Video: 'Video', Çıkartma: 'Sticker', Konum: 'Location', 'Kişi kartı': 'Contact card', Anket: 'Poll',
      'Sesli mesaj: {0}': 'Voice message: {0}', 'Sesli mesaj': 'Voice message', Mesaj: 'Message', Ben: 'Me', Durdur: 'Stop', 'Son sesleri yazıya dök': 'Transcribe recent voice notes', 'Sesler aranıyor': 'Looking for voice notes',
      'Dökülmemiş ses yok': 'Every voice note is already transcribed', '{0} / {1} dökülüyor': 'Transcribing {0} of {1}', '{0} ses yazıya döküldü': 'Transcribed {0} voice {0|note|notes}',
      '{0} ses yazıya döküldü, {1} tanesi alınamadı': 'Transcribed {0} voice {0|note|notes}, {1} could not be loaded', 'Dosyaları göster': 'Show files', Dosya: 'File', 'Mesaja git': 'Go to message', İndir: 'Download', dosya: 'file',
      'Bu aralıkta dosya yok.': 'No files in this range.', 'Sonra göndereceğin mesaj': 'Message to send later', 'Zamanlı mesaj': 'Scheduled message', 'Ne zaman': 'When', 'Hatırlatmayı kaldır': 'Remove reminder',
      'Cevap gelmezse hatırlat': 'Remind me if no reply', 'Kilidi kaldır': 'Remove lock', Kilitle: 'Lock', 'Cevap gelmezse {0} hatırlatılacak.': 'Reminder if there is no reply: {0}.', Mesajlarla: 'With messages',
      Özetle: 'Summarise', 'PDF yap': 'Make PDF', 'Sonra yaz': 'Write later', 'Saati gelince bildirim gelir, tıklayınca mesaj kutuya yazılmış olarak açılır. Göndermek sende.': 'You get a notification at that time. Click it and the message is ready in the box. You press send.',
      Zamanla: 'Schedule', 'Mesaj boş': 'The message is empty', 'İleri bir zaman seç': 'Choose a time in the future', Sil: 'Delete', 'Kısayol, örneğin: adres': 'Shortcut, for example: address', Kısayol: 'Shortcut',
      'Yazılacak metin': 'Text to insert', Metin: 'Text', 'Kısayol ve metin gerekli': 'Enter a shortcut and a text', 'Bu kısayol zaten var': 'This shortcut already exists', 'Mesaj kutusuna / yazıp kısayolu seç.': 'Type / in the message box and pick a shortcut.',
      'Kutuya yaz': 'Put in the box', Düzenle: 'Edit', Yeni: 'New', '{ad} kişinin adını, {tarih} bugünü, {saat} şu anki saati yazar.': '{name} adds the person’s name, {date} today’s date and {time} the current time.',
      'Mesaj, ses dökümü ya da not': 'Message, transcript or note', Sohbet: 'Chat', Notlar: 'Notes', 'Ses dökümleri': 'Transcripts', 'Mesajlarda aranıyor': 'Searching messages', Mesajlar: 'Messages', 'Bir şey bulunamadı.': 'Nothing found.',
      // ayarlar
      Gizlilik: 'Privacy', 'Sohbetleri bulanık göster': 'Blur chats', 'Kendiliğinden kilitle': 'Lock automatically', Kapalı: 'Off', '5 dakika sonra': 'After 5 minutes', '15 dakika sonra': 'After 15 minutes', '1 saat sonra': 'After 1 hour',
      'Şifreyi değiştir': 'Change password', 'Şifre belirle': 'Set a password', 'Bu hesapta {0} kilitli sohbet var. Kaldırmak için sohbete sağ tıkla.': 'This account has {0} locked {0|chat|chats}. Right-click a chat to remove its lock.',
      'Kilit, ekrana bakanlara karşı bir perdedir. Bilgisayarındaki WhatsApp verisini şifrelemez.': 'The lock hides chats from people looking at your screen. It does not encrypt WhatsApp’s data on this computer.',
      'Sessiz saatler': 'Quiet hours', 'Bildirimleri ve sesi kapat': 'Mute notifications and sound', Başlangıç: 'Start', Bitiş: 'End', 'Bildirimi gelsin: adlar, virgülle ayır': 'Always notify: names, separated by commas', İstisnalar: 'Exceptions',
      'Sabah özeti': 'Morning summary', 'Görevleri ve bekleyenleri bildir': 'Notify me about tasks and waiting chats', Saat: 'Time', Dil: 'Language', 'Arayüz dili': 'Interface language', 'Otomatik ({0})': 'Automatic ({0})',
      'Seslerin dili': 'Voice note language', 'Kendisi anlasın': 'Detect automatically', 'Çeviri dili': 'Translate to', Türkçe: 'Turkish', İngilizce: 'English', Almanca: 'German', Fransızca: 'French', İspanyolca: 'Spanish', Arapça: 'Arabic', Rusça: 'Russian',
      'Yapay zekâ modelleri': 'AI models', Klavye: 'Keyboard', 'Kısayolları kullan': 'Use shortcuts',
      'Alt+1 ile 9 arası hesaplar, Alt+B bugün, Alt+T görevler, Alt+S sohbet, Alt+Y yanıtlar, Alt+A ara, Alt+G gizlilik, Alt+L kilit.': 'Alt+1 to 9 for accounts, Alt+B today, Alt+T tasks, Alt+S chat, Alt+Y replies, Alt+A search, Alt+G privacy, Alt+L lock.',
      'Bu bilgisayarda, {0}': 'On this computer, {0}', 'İlk kullanımda iner, {0}': 'Downloads on first use, {0}', '{0} modelini sil': 'Delete model: {0}', 'Sesi yazıya dökme': 'Voice to text', 'Metin araçları': 'Text tools', '3,1 GB': '3.1 GB',
      'Ekran kartı hızlandırması kapalı olduğu için metin araçları çalışmaz, ses dökümü küçük modelle çalışır.': 'Graphics acceleration is off, so text tools don’t work and voice to text uses the small model.',
      // mesaj araçları
      'Bu seste konuşma bulunamadı.': 'No speech found in this voice note.', Kopyala: 'Copy', 'Görev yap': 'Make a task', 'Yeniden dök': 'Transcribe again', 'Yazıya dök': 'Transcribe', 'Ses alınıyor': 'Loading audio',
      Görev: 'Task', 'Görev ekle': 'Add task', 'Tarihi mesajdan aldım, istersen değiştir.': 'The date comes from the message. Change it if you like.', 'Tarih boş kalabilir. Doluysa o saatte bildirim gelir.': 'The date is optional. If you set one, you get a notification then.',
      'Eklendi, {0}': 'Added, {0}', 'Görev eklendi': 'Task added', Hazırlanıyor: 'Preparing', Kapat: 'Close', '{0} mesajına bak': 'Check the message from {0}', '{0} diline çevir': 'Translate to {0}', 'Türkçeye çevir': 'Translate to Turkish',
      'Bu mesajda çevrilecek metin yok': 'There is no text to translate in this message', Çeviri: 'Translation', 'Cevap öner': 'Suggest a reply', 'Önce bir sohbet aç': 'Open a chat first', 'Cevap önerileri': 'Suggested replies', 'Mesaj araçları': 'Message tools',
      // yapay zekâ
      'Yapay zekâ motoru kapandı, tekrar dene.': 'The AI engine stopped. Try again.', 'Model indiriliyor, %{0} ({1} GB)': 'Downloading model, {0}% ({1} GB)', 'Model hazırlanıyor': 'Preparing model', Çalışıyor: 'Working',
      'Metin araçları ekran kartı hızlandırması ister, bu bilgisayarda kapalı görünüyor.': 'Text tools need graphics acceleration, which looks turned off on this computer.', 'Model indirilsin mi?': 'Download the model?',
      'Metin araçları için {0} boyutunda bir model bir kez iner. Sonrasında internet gerekmez.': 'Text tools need a one-time {0} model download. After that they work offline.',
      'Sesi yazıya dökme için {0} boyutunda bir model bir kez iner. Sonrasında internet gerekmez.': 'Voice to text needs a one-time {0} model download. After that it works offline.', 'Mesajların ve seslerin bu bilgisayardan çıkmaz.': 'Your messages and audio never leave this computer.',
      'Model sunucusu hata verdi.': 'The model server returned an error.', 'Model dosyasının bir parçası eksik': 'Part of the model file is missing', 'Model dosyasının boyutu öğrenilemedi': 'Could not read the size of the model file', 'Parça yarım kaldı': 'A part was cut off',
      'İndirme yarıda kaldı. Tekrar denersen kaldığı yerden sürer.': 'The download was interrupted. Try again and it continues where it stopped.',
      // yazı şeridi
      'Sohbet açılamadı': 'Could not open the chat', Bitir: 'Finish', Konuş: 'Dictate', 'Söylediğini yazıya döker': 'Turns what you say into text', Düzelt: 'Fix', 'Yazım hatalarını düzeltir': 'Fixes spelling mistakes', Çevir: 'Translate', '{0} diline çevirir': 'Translates to {0}',
      Öner: 'Suggest', 'Son mesaja cevap önerir': 'Suggests a reply to the last message', 'Önce yazı kutusuna bir şey yaz': 'Type something in the message box first', 'Yazı değiştiği için sonuç panoya kopyalandı': 'The text changed, so the result was copied to the clipboard',
      'Düzeltilecek bir şey yok': 'Nothing to fix', 'Mikrofon izni yok. Adres çubuğundaki simgeden izin ver.': 'No microphone access. Allow it from the icon in the address bar.', 'Konuşma duyulmadı': 'No speech heard',
      'Sohbet değiştiği için yazı panoya kopyalandı': 'The chat changed, so the text was copied to the clipboard',
      // kilit
      'Şimdiki şifre': 'Current password', 'Yeni şifre': 'New password', 'Yeni şifre, tekrar': 'New password, again', 'Şimdiki şifre yanlış.': 'The current password is wrong.', 'En az dört karakter olsun.': 'Use at least four characters.', 'İki şifre aynı değil.': 'The passwords don’t match.',
      'Şifre kaydedildi': 'Password saved', 'Hem ekran hem sohbet kilidi bu şifreyle açılır. Unutursan geri getirilemez.': 'This password opens both the screen lock and chat locks. It can’t be recovered if you forget it.', Şifre: 'Password', 'Biraz bekle': 'Wait a moment',
      'Şifre yanlış.': 'Wrong password.', Aç: 'Unlock', 'WhatsApp kilitli': 'WhatsApp is locked', '{0} kilitlendi': '{0} locked', 'Bu sohbet kilitli': 'This chat is locked', 'Şifreyle aç': 'Open with password', 'Sohbeti kilitle': 'Lock chat', 'Sohbet notları': 'Chat notes',
      'Cevap gelmezse {0} hatırlatırım': 'Reminder set if there is no reply: {0}', '{0} cevap vermezse': 'If {0} doesn’t reply', '2 saat sonra': 'In 2 hours', 'Yarın {0}': 'Tomorrow {0}', '3 gün sonra': 'In 3 days', 'Bu arada cevap gelirse hatırlatma kendiliğinden silinir.': 'If a reply comes first, the reminder is removed.',
      'Yeni mesaj': 'New message',
      // köprü ve arka plan
      'WhatsApp değişmiş olabilir.': 'WhatsApp may have changed.', 'Sohbet bulunamadı': 'Chat not found', 'Mesaj bulunamadı': 'Message not found', 'Bu mesajda dosya yok': 'This message has no file', 'Dosya indirilemedi': 'Could not download the file',
      'Dosya artık indirilemiyor. Telefonda duruyorsa WhatsApp içinden aç.': 'The file can no longer be downloaded. If it is still on your phone, open it in WhatsApp.', 'Bu numara WhatsApp kullanmıyor': 'This number is not on WhatsApp',
      'WhatsApp altyapısını değiştirmiş, ek hesap güvenle açılamadı. Eklentinin güncellenmesi gerekiyor.': 'WhatsApp changed how it works, so the extra account could not be opened safely. The extension needs an update.',
      Tamamlandı: 'Done', '1 saat ertele': 'Snooze 1 hour', '{0} için mesajın hazır': 'Your message for {0} is ready', 'Sohbette aç': 'Open in chat', '{0} hâlâ cevap vermedi': '{0} still hasn’t replied', '{0} tarihinden beri bekliyorsun.': 'You have been waiting since {0}.',
      '{0} görev': '{0} {0|task|tasks}', '{0} cevap bekleyen sohbet': '{0} {0|chat|chats} waiting for your reply', Günaydın: 'Good morning', 'Bugün {0} var.': 'Today: {0}.', '{0} ve {1}': '{0} and {1}', Göster: 'Show',
      // döküm sayfası
      'Sohbet dökümü': 'Chat transcript', 'Bu dökümün süresi dolmuş. WhatsApp sekmesinden yeniden oluştur.': 'This transcript has expired. Create it again from the WhatsApp tab.', '{0} sohbet dökümü': 'Chat with {0}', '{0} mesaj, döküm tarihi {1}': '{0} {0|message|messages}, created {1}', 'PDF olarak kaydet': 'Save as PDF',
    },
  };
  const DILLER = { tr: 'Türkçe', en: 'English' };
  const tarayici = () => { try { return chrome.i18n.getUILanguage(); } catch { return 'en'; } };
  const otomatik = () => { const d = tarayici().slice(0, 2); return Object.hasOwn(DILLER, d) ? d : 'en'; };
  const D = {
    SOZLUK, DILLER, otomatik, dil: otomatik(),
    // Ayardaki seçim ("oto" ya da dil kodu); dil değiştiyse true döner.
    sec(ayar) { const y = Object.hasOwn(DILLER, ayar || '') ? ayar : otomatik(); const degisti = y !== D.dil; D.dil = y; return degisti; },
    c: (s, ...a) => (SOZLUK[D.dil]?.[s] ?? s).replace(/\{(\d)(?:\|([^|}]*)\|([^}]*))?\}/g, (_, i, tekil, cogul) => (cogul === undefined ? a[i] : Number(a[i]) === 1 ? tekil : cogul)),
    // Köprü, motor ve arka plan hataları Türkçe anahtarla gelir; sondaki [ayrıntı] olduğu gibi kalır.
    hata: (s) => { const m = /^([\s\S]*?)( \[[^\]]*\])?$/.exec(String(s)); return D.c(m[1]) + (m[2] || ''); },
    yerel: () => (D.dil === 'tr' ? 'tr-TR' : globalThis.navigator?.language?.startsWith('en') ? navigator.language : 'en-GB'),
  };
  globalThis.wcDil = D;
})();
