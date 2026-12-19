# DeskFlow 2.0

**Kurum içi IT destek taleplerini tek ekrandan takip edin.** Personel bir sorun bildirir, IT ekibi ortak havuzdan talebi üstlenir ve çözümü kaydeder. Personel, talebin ilk kez kim tarafından görüldüğünü ve şu anda kimin ilgilendiğini ayrı ayrı görebilir.

[V2’yi tarayıcıda aç](https://yagozdemir.github.io/DeskFlow/) · [V2 indir](https://github.com/Yagozdemir/DeskFlow/archive/refs/tags/v2.0.0.zip) · [Sürüm notları](CHANGELOG.md) · [English](#english)

![DeskFlow V2 yönetici paneli, örnek talep sayıları ve iş kuyruğu](docs/screenshots/v2-dashboard.png)

## Kurulumsuz demo

[DeskFlow V2’yi açın](https://yagozdemir.github.io/DeskFlow/) ve **Personel** seçin. Aynı tarayıcı profilinde yeni bir sekmede aynı adresi açıp **IT Destek** seçin. İki sekme üzerinden bir talebi oluşturabilir, üstlenebilir ve kapatabilirsiniz.

Hızlı giriş düğmeleri şifresiz çalışır. Elle giriş için `personel`, `it`, `it2` veya `admin` kullanıcı adını ve ortak örnek şifre `Deskflow123!` değerini kullanın. Tarayıcı demosunda eklenen hesaplar da bu örnek şifreyi kullanır.

Bu demoda hesaplar örnektir. Rol seçimi erişim güvenliği sağlamaz. Talepler ve ekler yalnızca bu tarayıcının IndexedDB alanında kalır. Başka cihazlarla veya yerel sunucuyla eşitlenmez. Gerçek kişisel bilgi ve özel dosya kullanmayın. Site verilerini silmek demo kayıtlarını da siler.

## Başlangıç

[Node.js 26](https://nodejs.org/) ile test edildi. ZIP dosyasını çıkarın ve proje klasöründe çalıştırın.

```sh
node server.cjs
```

[127.0.0.1:8787](http://127.0.0.1:8787/) adresini açın. Uygulama Node.js ile gelen SQLite modülünü kullanır. Çalıştırmak için paket kurulumu gerekmez. Bu kurulum ayrı bir SQLite veritabanıyla çalışır.

### İki sekmede deneyin

1. İlk sekmede **Personel** ile giriş yapın. **Yeni talep** üzerinden bir sorun bildirin. Ekran görüntüsü eklemek için Ctrl+V kullanabilirsiniz.
2. İkinci sekmede **IT Destek** ile giriş yapın. **Talep havuzu** üzerinden kaydı açın. İlk sekmede görüntüleme zamanı görünür. **Üzerime al** ile sorumluluğu devralın.
3. Personelle yazışın, gerekiyorsa IT ekibine özel not bırakın. Çözümü girip talebi kapatın. Personel çözüm notunu okuyabilir ve sorun sürüyorsa talebi yeniden açabilir.
4. **Yönetici** hesabıyla personel kayıtlarını, açık iş dağılımını ve raporları inceleyin.

| Personel | IT ekibi |
| --- | --- |
| ![Kategori, etki ve dosya alanları](docs/screenshots/v2-request.png) | ![Ctrl+K ile talep arama ve durum filtreleri](docs/screenshots/v2-search.png) |

## Kullanım notları

- **Arama ve bildirimler** — IT ve yönetici hesaplarında Ctrl+K ile arama yapın. Bildirimler bölümünden ses ve ses düzeyini seçin. Tarayıcı, ses için önce sayfayla etkileşim isteyebilir. Askıya alınan sekmelerde güncellemeler gecikebilir.
- **Dosyalar** — En fazla 5 dosya, dosya başına 5 MiB ve toplam 10 MiB. PNG, JPG, JPEG, WebP, PDF, TXT, LOG, CSV, DOCX, XLSX ve PPTX desteklenir. Form metni sekmede tutulur. Yenileme sonrası dosyaları tekrar seçin. Gönderilen ekler SQLite içinde saklanır. Dosya kontrolleri kötü amaçlı yazılım taraması yapmaz.
- **Yardım** — Sağ alttaki yerel asistan yaygın sorunlar için adımlar önerir. Hazırladığı talebi düzenleyip onaylayabilirsiniz. İlk girişteki rehberi menüden tekrar açabilirsiniz. Türkçe ve İngilizce dil seçenekleri, açık ve koyu temalar ve hareketleri durdurma seçeneği bulunur.
- **Raporlar** — Tarih aralığı açılış gününe göre filtreler. İlk yanıt süresi ilk herkese açık IT mesajı veya kapanışa göre hesaplanır. Görüntüleme tek başına yanıt sayılmaz. Grafiklerde her kapanış sayılır. Yeniden açılma oranı en az bir kez kapatılan benzersiz talepleri esas alır.

## Çalışma modları ve veriler

Varsayılan demo modunda yalnızca örnek veri kullanın. Windows üzerinde veritabanı `%LOCALAPPDATA%\DeskFlow\portal.sqlite` konumundadır. Diğer sistemlerde varsayılan dizin `~/DeskFlow` olur. `DB_PATH` ile dosya yolunu, `PORT` ile portu değiştirebilirsiniz. Mevcut veritabanını güncellemeden önce sunucuyu durdurup yedek alın. Şema ilk çalıştırmada otomatik güncellenir.

Ayrı hesaplarla yerel kullanım için `DESKFLOW_MODE=company` ayarlayın. İlk başlatmada `DESKFLOW_ADMIN_PASSWORD` değişkenini güvenli bir şekilde tanımlayın (8–256 karakter). Kurulumdan sonra bu değişkeni kaldırın. İlk kullanıcı adı `admin` olur. Bu mod varsayılan olarak `company.sqlite` kullanır ve demo girişlerini, örnek görünümü, V1 erişimini kapatır.

Her iki mod da yalnızca 127.0.0.1 üzerinde dinler. Ağ dağıtımı, TLS ve kurumsal tek oturum açma ayrıca planlanmalıdır. Eski tarayıcı demosu demo modunda [yerel /v1](http://127.0.0.1:8787/v1) üzerinden çalışır. V1 tarayıcı kayıtları V2 veritabanına aktarılmaz.

## English

DeskFlow is a local IT help desk built with Node.js, SQLite and vanilla JavaScript. Staff submit tickets and see when support first opens them. IT agents claim, transfer, discuss and resolve tickets. Administrators manage users and review workloads. The interface supports Turkish and English.

Run `node server.cjs` with Node.js 26 and open [localhost](http://127.0.0.1:8787/) in two tabs. Select **EN**, then try staff and IT support with sample data. The server binds to loopback. The [interactive browser demo](https://yagozdemir.github.io/DeskFlow/) runs without a server. Its sample roles share data only across tabs of the same browser profile. Use synthetic data only.

## Tests

Sunucu testleri Node.js ile çalışır. Tarayıcı testleri için Chrome ve proje dizininden erişilebilen `playwright-core` gerekir.

```sh
node --test tests/api.cjs tests/core.test.cjs tests/attachments.cjs tests/timeline.cjs
npm install --no-save --no-package-lock playwright-core
node tests/portal-flow.cjs
node tests/portal-media.cjs
node tests/portal-assistant.cjs
node tests/pages.cjs
node tests/browser.cjs
```

Son komut eski V1 demosunu kontrol eder.

**Yağız Özdemir** · [GitHub](https://github.com/Yagozdemir)
