'use strict';
const mountLanguage = (() => {
  let english = localStorage.getItem('deskflow.lang') === 'en';
  const words = new Map(
    `
Demo hesabı|Demo account
Hızlı giriş|Quick sign-in
Kurulum ve indirme|Setup and download
Bu demo yalnızca bu tarayıcıda çalışır. Gerçek bilgi veya dosya kullanma.|This demo runs only in this browser. Use sample data and files.
Pzt|Mon
Sal|Tue
Çar|Wed
Per|Thu
Cum|Fri
Cmt|Sat
Paz|Sun
İlk herkese açık IT mesajına veya çözüme kadar geçen süre.|Time to first public IT reply or resolution.
Bekleme süresi bilinen yeni veya beklemedeki talep yok.|No waiting ticket with a known start time.
Çubuklar, her çalışana atanmış açık ve kapanan talepleri karşılaştırır. Atama bekleyenler ve eski ekip üyeleri dahil edilmez.|Bars compare open and closed tickets by assignee. Unassigned tickets and former team members are excluded.
Henüz talep yok|No tickets yet
İlk talep açıldığında kategorisi burada görünecek.|The first ticket's category will appear here.
Ekip üyesi seç|Select team member
Devretme|Do not transfer
Talep açıldı|Ticket created
IT görüntüledi|Seen by IT
Görüntüleme kaydedilemedi.|Could not save the view receipt.
Üstlenildi|Claimed
Görev atandı|Assigned
Beklemeye alındı|Put on hold
Çalışma sürdürüldü|Work resumed
Yeniden açıldı|Reopened
Yeni mesaj|New message
Talebi incele|Review ticket
Yanıtın bekleniyor|Awaiting your reply
IT ekibinin üstlenmesi bekleniyor|Awaiting IT assignment
Son yanıt|Latest reply
Talep kapatıldı.|Ticket closed.
Talep güncellendi.|Ticket updated.
Hesap oluşturuldu.|Account created.
Hesap güncellendi.|Account updated.
Talebin IT ekibine iletildi.|Sent to IT.
Bu ölçütlere uygun talep yok.|No tickets match your filters.
Ekip içi bilgi paylaşırken Dahili not sekmesini seç.|Use an internal note when sharing information with IT.
Yalnızca IT ekibiyle paylaşacağın mesajlarda Dahili not seçeneğini kullan.|Use an internal note to share information with IT only.
Dahili not bırak|Leave an internal note
Sesi ayarla|Set sound
Görevi devret|Transfer a ticket
Ekibe katılanlar|New team members
IT ekibine yaz|Message IT
Sorun devam mı ediyor?|Still having trouble?
DeskFlow · IT Destek Merkezi|DeskFlow · IT Support Center
IT DESTEK MERKEZİ|IT SUPPORT CENTER
Sorununu bildir.|Report an issue.
Çözümü takip et.|Track the fix.
IT ekibinle yazış, dosya paylaş ve taleplerini tek yerden yönet.|Chat with IT, share files and manage your tickets in one place.
Hoş geldin|Welcome back
Devam etmek için DeskFlow hesabına giriş yap.|Sign in to your DeskFlow account to continue.
Kullanıcı adı|Username
Kullanıcı adını gir|Enter your username
Şifre|Password
Şifreni gir|Enter your password
Şifreyi göster|Show password
Şifreyi gizle|Hide password
Giriş yap|Sign in
Yerel demo · Test hesabıyla giriş|Local demo · Try a test account
Personel|Staff
IT Destek|IT Support
Yönetici|Admin
Animasyonu duraklat|Pause animation
Animasyonu başlat|Play animation
Koyu temaya geç|Switch to dark mode
Açık temaya geç|Switch to light mode
Hareketi azalt|Reduce motion
Animasyonları aç|Enable animations
Cihazda hareket azaltma açık|Reduced motion enabled on device
Destek Merkezi|Support Center
Destek|Support
Yeni talep|New ticket
Taleplerim|My tickets
Kapatılanlar|Closed
Son talepler|Recent tickets
Hızlı başlangıç|Quick start
VPN bağlantısı|VPN connection
Hesap erişimi|Account access
Yazıcı sorunu|Printer issue
İPUCU|TIP
Kullanım rehberi|User guide
Rehber|Guide
İpuçlarını gizle|Hide tips
İpuçlarını göster|Show tips
Sonraki ipucu|Next tip
Çıkış yap|Sign out
Bildirimler|Notifications
Nasıl yardımcı olabiliriz?|How can we help?
Aktif taleplerin|Your active tickets
Açık taleplerini takip et veya IT ekibine yeni bir sorun bildir.|Track your tickets or report a new issue to IT.
Donanım|Hardware
Yazılım|Software
Ağ ve internet|Network & internet
Hesap ve erişim|Account & access
Diğer|Other
Bilgisayar, ekran, yazıcı|Computer, monitor, printer
Uygulama, kurulum, lisans|Apps, setup, licensing
Wi-Fi, VPN, bağlantı|Wi-Fi, VPN, connectivity
Şifre, e-posta, yetki|Password, email, permissions
Farklı bir konuda destek|Other support needs
Liste|List
Listede numara, başlık, kişi, kategori…|Search by ID, title, person, category…
Tüm aciliyetler|All priorities
Aciliyet|Priority
Sıralama|Sort
Önerilen sıra|Recommended
Son güncellenen|Recently updated
En eski talep|Oldest first
Önce acil işler|Urgent first
İşimi yavaşlatıyor|Slows my work
İşimi engelliyor|Blocks my work
Henüz açık talebin yok|No open tickets
Bir sorun mu var? IT ekibine ilet, gelişmeleri buradan takip et.|Need help? Let IT know and track progress here.
Talep oluştur|Create ticket
Burada henüz talep yok|No tickets yet
Eşleşen talep yok|No matching tickets
Filtreleri temizle|Clear filters
Talep ara|Search tickets
Çalışma alanı|Workspace
Genel bakış|Overview
Talep havuzu|Ticket queue
Üzerimdeki talepler|Assigned to me
Ekip işleri|Team tickets
Yönetim|Management
Raporlar|Reports
Havuz|Queue
İşlerim|My work
Diğer sayfalar|More pages
Havuzda atama bekleyen talep yok.|No tickets awaiting assignment.
Örnek görünüm|Sample view
Örnek verileri görüntülüyorsun.|Viewing sample data.
Gerçek verilere dön|Back to live data
Açık talepler|Open tickets
Atama bekleyenler|Unassigned
Kapanan talepler|Closed tickets
Talep hareketleri|Ticket activity
Son 7 gün|Last 7 days
Kapatma işlemi|Closures
Son 7 günde hareket yok|No activity in the last 7 days
Durum dağılımı|Status breakdown
Tüm zamanlar|All time
Yeni|New
İşlemde|In progress
Beklemede|On hold
Kapatıldı|Closed
Toplam|Total
Atanmadı|Unassigned
Üzerime al|Claim ticket
Tüm ekip|Entire team
Ben hariç|Others only
Talep listesi|Ticket list
Yeni talepler otomatik olarak burada görünecek.|New tickets appear here automatically.
Ana menü|Main menu
Destek geçmişi|Support history
Rehberi kapat|Close guide
Rehberi atla|Skip tour
Geri|Back
İleri|Next
Bitir|Finish
Kapat|Close
Yeni talep aç|Create a ticket
Buradan sorununu IT ekibine iletebilirsin. Kaydedilmiş bir taslağın varsa devam etme seçeneği de burada.|Report an issue to IT here. If you saved a draft, you can resume it here too.
Talebini bul|Find a ticket
Talep numarasını, başlığı veya kategoriyi yaz. Alttaki filtrelerden aciliyeti ve sıralamayı değiştirebilirsin.|Enter a ticket ID, title or category. Use the filters below to select priority and sort order.
Yanıtları takip et|Follow replies
Açık talebini seçerek son durumu görebilir ve Yazışmalar bölümünden IT ekibine mesaj gönderebilirsin.|Open your ticket to check its status and message IT in the conversation.
Çözümleri incele|Review resolutions
Kapatılanlar bölümünden çözüm notunu okuyabilirsin. Sorun devam ediyorsa talebi yeniden açabilirsin.|Open Closed to read the resolution. Reopen the ticket if the issue persists.
Açık talepleri gör|View open tickets
Bu kartlar alttaki listeyi süzer. Atama bekleyenleri, üzerindeki işleri ve kapanan talepleri ayrı ayrı görebilirsin.|Use these cards to filter the list by unassigned, assigned to you or closed tickets.
Tüm taleplerde ara|Search all tickets
Buradan veya Ctrl + K ile her sayfada numara, başlık, kişi ya da kategori arayabilirsin.|Search by ID, title, person or category from anywhere using Ctrl + K.
Havuzu kontrol et|Check the queue
Henüz atanmamış talepler burada toplanır. Önerilen sırada işi engelleyen talepleri önce görürsün.|Unassigned tickets appear here. Recommended sorting puts work blockers first.
Talebi üstlen|Claim a ticket
Talep geldiğinde satırdaki Üzerime al düğmesiyle çalışmaya başla. Talep senin listene geçer.|Select Claim ticket to move an incoming ticket to your list.
Yanıt yaz veya not bırak|Reply or leave a note
Üstlendiğin talebi aç. Personele yanıt bölümünü talep sahibi de görür. Dahili notları yalnızca IT ekibi okur.|Open a claimed ticket. The requester can see your replies. Only IT can see internal notes.
Takip et ve kapat|Follow up and close
Talep detayında bekleme nedeni ve takip tarihi seçebilirsin. Sorun çözülünce Talebi kapat ile çözümünü kaydet.|Set a hold reason and follow-up date. Use Close ticket to record the resolution.
Ekip işlerini ayır|Filter team tickets
Tüm ekip sana atanmış işleri de içerir. Yalnızca diğer çalışanları görmek için Ben hariç seçeneğini kullan.|Entire team includes your tickets. Select Others only to exclude them.
Haftayı incele|Review the week
Bu grafikte son yedi günün yeni talepleri ve kapatma işlemleri yer alır. Yeniden açılan bir talebin önceki kapanışı sayılmaya devam eder.|This chart shows new tickets and closures over seven days. Reopening a ticket preserves past closures.
Personel hesabı oluştur|Create an account
Yeni çalışan için kullanıcı adı, departman ve yetki belirle. Mobilde Personel ve Raporlar sayfalarını Diğer menüsünde bulabilirsin.|Set a username, department and role for a new employee. On mobile, find Staff and Reports under More.
Hesapları düzenle|Edit accounts
Düzenle ile rolü değiştirebilir veya hesabı pasifleştirebilirsin. Açık görev varsa yeni sorumlusunu seç.|Use Edit to change roles or deactivate accounts. Assign any open tasks to a new owner.
Dönem seç|Choose a date range
Burada seçtiğin tarihler arasında açılan taleplerin ilk yanıt süresini, yeniden açılma oranını ve iş dağılımını inceleyebilirsin.|Review first response times, reopen rates and workload for tickets created within the selected range.
Bildirimleri takip et|Track notifications
Yeni yanıtları buradan açabilirsin. Bir bildirimi okumak diğerlerini etkilemez.|Open replies here. Reading one notification leaves the others unread.
Okunmamış hareketleri burada bulabilirsin. Ayarlar sekmesinde yeni talep sesini seçebilir ve deneyebilirsin.|Find unread activity here. Choose and preview a sound in Settings.
Görünümü kişiselleştir|Personalize your view
Hareketi duraklatabilir ve güneş ya da ay simgesiyle temayı değiştirebilirsin. Tercihlerin bu tarayıcıda saklanır.|Pause animation and use the sun or moon to switch themes. This browser remembers your preferences.
Son yanıtı gör|View latest reply
Bir kategori seç|Choose a category
Güncel talebini bu karttan açabilirsin. Yeni bir sorun için Yeni talep düğmesini kullan.|Open your current ticket here. For another issue, select New ticket.
Sorununa en yakın kartı seç. Açılan formda dosya ekleyebilir veya Ctrl + V ile ekran görüntüsü yapıştırabilirsin.|Choose the closest match. Attach files or paste a screenshot using Ctrl + V in the form.
Yeni destek talebi|New support ticket
Kategori|Category
Detaylar|Details
Hangi konuda destek istiyorsun?|What do you need help with?
Sorununa en yakın kategoriyi seç. Emin değilsen Diğer ile devam edebilirsin.|Choose the closest category. If unsure, select Other.
Kategori değiştir|Change category
Başlık|Title
Konum|Location
Kat, oda veya uzaktan|Floor, room or remote
Sorunu anlat|Describe the issue
İşini ne kadar etkiliyor?|How does this affect your work?
Dosya ekle|Attach files
Dosya seç veya buraya sürükle|Choose files or drag them here
Ekran görüntüsünü Ctrl + V ile yapıştırabilirsin.|Paste a screenshot with Ctrl + V.
En fazla 5 dosya · Dosya başına 5 MB · Toplam 10 MB|Up to 5 files · 5 MB per file · 10 MB total
Metin bu sekmede korunur.|Text is saved in this tab.
Sayfa yenilenirse ekleri tekrar seçmen gerekir.|Select the attachments again if you reload the page.
Talebi gönder|Submit ticket
Taslak kaydedildi|Draft saved
Taslak geri yüklendi|Draft restored
Kaydedilmiş taslak|Saved draft
Taslağa devam|Continue draft
Taslağa dön|Return to draft
Taslak silinsin mi?|Delete draft?
Taslağı sil ve başla|Delete draft and start
Yazdığın metin ve göndermediğin ekler silinecek.|Your text and unsent attachments will be deleted.
İkinci ekranım görüntü vermiyor|My second monitor is blank
Hangi cihazı kullanıyorsun? Sorun başladığında ne oldu?|Which device are you using? What happened when the issue started?
Excel açılırken kapanıyor|Excel closes on startup
Hangi uygulamada, hangi adımda sorun yaşıyorsun?|Which app and which step causes the issue?
VPN bağlantısı sürekli kopuyor|My VPN keeps disconnecting
Hangi ağa bağlanıyorsun? Ne sıklıkla kesiliyor?|Which network are you using? How often does it disconnect?
Ortak klasöre erişemiyorum|I can't access a shared folder
Hangi sisteme erişmek istiyorsun? Şifreni veya doğrulama kodunu paylaşma.|Which system do you need? Never share a password or verification code.
Toplantı odası için teknik destek|Meeting room support
Neye ihtiyacın var? Ne zaman ve nerede destek gerekiyor?|What do you need? When and where is help needed?
Okunmamış|Unread
Tümü|All
Ayarlar|Settings
Ses açık|Sound on
Ses kapalı|Sound off
Sessize al|Mute
Sesi aç|Unmute
Sesi etkinleştir|Enable sound
Tümünü okundu işaretle|Mark all as read
Yeni bildirim yok.|No new notifications.
Yeni talep sesi|New ticket sound
Bildirim tonu|Notification tone
Ses seviyesi|Volume
Sesi dene|Test sound
Kristal|Crystal
Yumuşak|Soft
Üç nota|Three notes
Anlık bağlantı açık|Live updates enabled
Yeni talep geldiğinde bu sekmede ses çalar.|New tickets play a sound in this tab.
Tercihlerin bu tarayıcıda saklanır. Deneme sesi, bildirimler kapalıyken de çalar.|Settings are saved in this browser. The preview plays even when muted.
Panel açıkken yeni talepleri izleriz. Sekme uykuya geçerse veya tarayıcı sesi engellerse bildirim gecikebilir.|Notifications may be delayed if this tab sleeps or the browser blocks sound.
Numara, başlık, personel veya kategori|ID, title, staff or category
Açık|Open
Acil|Urgent
Kapalı|Closed
Bekleme|Waiting
Beklemeye al|Put on hold
Bekleme nedeni|Hold reason
Personelden yanıt|Requester response
Parça|Parts
Dış destek|External support
Takip tarihi (isteğe bağlı)|Follow-up date (optional)
Geri dön|Go back
Talebi kapat|Close ticket
Çözüm açıklaması|Resolution details
Çözümü kaydet ve kapat|Save resolution and close
Çözüm notunu personel de görecek. Sorunun nedenini ve yaptığın işlemi kısaca yaz.|The requester will see this resolution. Briefly describe the cause and your fix.
Yeniden aç|Reopen
Sorumlu|Assigned to
Son işlem|Last activity
Açıldı|Opened
Devam et|Resume
Görevi ata veya devret|Assign or transfer
IT çalışanı|IT technician
Ata|Assign
İşlem geçmişi|History
Yazışmalar|Conversation
Personele yanıt|Reply to requester
Dahili not|Internal note
Yalnızca IT ekibi görebilir|Visible only to IT
Notu kaydet|Save note
Personelin göreceği yanıt|Reply visible to requester
IT ekibine mesaj|Message IT
Mesajını yaz…|Write a message…
Gönder|Send
Çözüm|Resolution
Personel ekle|Add staff
Hesaplar|Accounts
Personel dizini|Staff directory
Personel ara…|Search staff…
Düzenle|Edit
Hesabı düzenle|Edit account
Ad soyad|Full name
Departman|Department
Yetki|Role
Hesap durumu|Account status
Aktif|Active
Pasif|Inactive
Değişiklikleri kaydet|Save changes
Hesap oluştur|Create account
Şifre (en az 8 karakter)|Password (at least 8 characters)
Hesapları ve erişim rollerini buradan yönet.|Manage accounts and access roles here.
Açılış tarihi|Creation date
Başlangıç|Start
Bitiş|End
Toplam talep|Total tickets
Atama bekleyen|Unassigned
Kapanan|Closed
Ortanca ilk yanıt|Median first response
Yeniden açılma|Reopen rate
En uzun bekleyen|Longest wait
Ekip iş yükü|Team workload
Kategori dağılımı|Category breakdown
Ekipteki iş dağılımını ve en sık karşılaşılan sorunları incele.|Review team workload and common issues.
Seçilen dönemde açılan taleplerin bugünkü durumu ve tüm geçmişi.|Current status and full history of tickets created in this period.
Seçili dönemde her kategorinin payı.|Share of each category for this period.
Üstlendiğin talepleri takip et. Çözüm hazır olduğunda talebi açıp kapatabilirsin.|Track tickets assigned to you and close them when resolved.
Menüdeki ekip sayısına senin üzerindeki açık talepler de dahildir.|The team count includes your open tickets.
Henüz kimseye atanmayan talepler burada. Bir talebi açıp “Üzerime al” ile çalışmaya başla.|Unassigned tickets appear here. Select Claim ticket to get started.
Çözüm notlarını incele. Yeniden açılan talepler ortak havuza döner.|Review resolutions. Reopened tickets return to the queue.
Çözüm notuna bakmak veya sorun sürüyorsa talebi yeniden açmak için bir kayıt seç.|Select a ticket to review the resolution or reopen it if needed.
İş yükünü incele|Review workload
Raporlar bölümünde ekipteki açık ve kapanan görevleri karşılaştır.|Compare open and closed tickets in Reports.
Ekran görüntüsü ekle|Add a screenshot
Talep formunda|In the ticket form, press
ile ekran görüntüsünü yapıştır.|to paste a screenshot.
Havuzdaki talebi açıp Üzerime al ile kendi listene taşı.|Open a ticket in the queue and select Claim ticket.
İndir|Download
Kullanıcı adı veya şifre hatalı.|Incorrect username or password.
`
      .trim()
      .split('\n')
      .map((line) => line.split('|')),
  );
  const saved = new WeakMap();
  const translate = (s) =>
    words.get(s) ??
    s
      .split(' · ')
      .map(
        (t) =>
          words.get(t) ??
          t
            .replace(
              /^(\d+) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara)\b/,
              (_, d, m) =>
                d +
                ' ' +
                'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[
                  'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara'.split(' ').indexOf(m)
                ],
            )
            .replace(/^(\d+) dk$/, '$1 min')
            .replace(/^(\d+) sa$/, '$1 h')
            .replace(/^<1 dk$/, '<1 min')
            .replace(/^(\d+) \/ (\d+) kişi$/, '$1 / $2 people')
            .replace(/^(\d+) açık$/, '$1 open')
            .replace(/^(\d+) (?:kapalı|kapanan)$/, '$1 closed')
            .replace(
              /^En az bir kez kapanan (\d+) talepten (\d+) tanesi tekrar açıldı\.$/,
              '$2 of $1 closed tickets reopened.',
            )
            .replace(
              /^(\d+) (Ocak|Şubat|Mart|Nisan|Mayıs|Haziran|Temmuz|Ağustos|Eylül|Ekim|Kasım|Aralık) (\d+) .+$/,
              (_, d, m, y) =>
                new Date(
                  y,
                  'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'
                    .split(' ')
                    .indexOf(m),
                  d,
                ).toLocaleDateString('en-GB', { dateStyle: 'full' }),
            )
            .replace(/^(.+) ilgileniyor$/, '$1 is working on it')
            .replace(/^Merhaba, /, 'Hello, ')
            .replace(/^\/ /, '/ ')
            .replace(
              /^([0-9]+) talep havuzda atama bekliyor\.$/,
              (_, n) => n + (n === '1' ? ' ticket' : ' tickets') + ' awaiting assignment.',
            )
            .replace(/^(\d+) talep$/, (_, n) => n + (n === '1' ? ' ticket' : ' tickets'))
            .replace(/^(\d+) aktif görev$/, (_, n) => n + (n === '1' ? ' active task' : ' active tasks'))
            .replace(/^(\d+) açık talep$/, (_, n) => n + (n === '1' ? ' open ticket' : ' open tickets'))
            .replace(/^\/ (.+)$/, (_, label) => '/ ' + (words.get(label) || label)),
      )
      .join(' · ');
  function apply(node, key, value, set) {
    const current = saved.get(node) || {};
    const raw = current[key]?.result === value ? current[key].raw : value;
    const result = english ? raw.replace(/\S[\s\S]*\S|\S/, (s) => translate(s)) : raw;
    if (result !== value) {
      current[key] = { raw, result };
      saved.set(node, current);
      set(result);
    }
  }
  const attrs = ['aria-label', 'placeholder', 'title', 'data-summary'];
  function localize(node) {
    if (node.nodeType === 3) {
      const owner = node.parentElement;
      if (
        !owner ||
        !node.data.trim() ||
        owner.closest(
          '#df-helper,script,style,svg,textarea,.copy,.df-identity,.ticket-user,.profile strong,.subject strong,.focus-ticket strong,.ticket-context strong,.recent-link strong,#panel>h2,.df-file strong,.language-switch',
        )
      )
        return;
      if (owner.tagName === 'OPTION' && !owner.hasAttribute('value')) owner.value = owner.textContent;
      apply(node, 'text', node.data, (v) => (node.data = v));
    } else if (
      node.nodeType === 1 &&
      !node.closest('#df-helper') &&
      !node.matches('svg,script,style,.language-switch')
    ) {
      for (const a of attrs)
        if (node.hasAttribute(a)) apply(node, a, node.getAttribute(a), (v) => node.setAttribute(a, v));
      for (const child of node.childNodes) localize(child);
    }
  }
  const observer = new MutationObserver((changes) => {
    if (!english) return;
    for (const c of changes) {
      if (c.type === 'childList') c.addedNodes.forEach(localize);
      else localize(c.target);
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    characterData: true,
    childList: true,
    attributes: true,
    attributeFilter: attrs,
  });
  function update() {
    document.documentElement.lang = english ? 'en' : 'tr';
    document
      .querySelectorAll('.language-switch button')
      .forEach((el) => el.setAttribute('aria-pressed', String(el.lang === document.documentElement.lang)));
    localize(document.body);
    localize(document.querySelector('title'));
  }
  return function () {
    const bar = document.querySelector('.sky-tools,.head-tools');
    if (!bar || bar.querySelector('.language-switch')) return;
    const switcher = document.createElement('div');
    switcher.className = 'language-switch';
    switcher.setAttribute('role', 'group');
    switcher.setAttribute('aria-label', 'Dil / Language');
    switcher.innerHTML =
      '<button type="button" lang="tr" aria-label="Türkçe">TR</button><button type="button" lang="en" aria-label="English">EN</button>';
    switcher.onclick = (e) => {
      if (!e.target.lang) return;
      english = e.target.lang === 'en';
      localStorage.setItem('deskflow.lang', e.target.lang);
      update();
    };
    bar.insertBefore(switcher, bar.querySelector('#motion-switch,#workspace-motion,#theme-toggle'));
    update();
  };
})();
