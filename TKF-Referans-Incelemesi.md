# The Kyiv Frontline | Editoryal sayfa incelemesi

18 Aralık 2026 · [Mevcut proje](https://github.com/berkdemo/kyivfr) · [Reuters](https://www.reuters.com/) · [Kyiv Post](https://www.kyivpost.com/)

Kapsam, ana menülerdeki bölüm ve alt bölüm hedefleri, seçilmiş arşivler ve haber örnekleridir. Her haberi veya her arşiv sayfasını kapsamaz. Sayfa metni, bağlantı sırası ve bölüm başlıkları incelendi. Reuters kartlarının yerleşimi için paylaştığın ekran görüntüsü esas alındı. Her sayfada ayrı bir mobil ve masaüstü görsel testi yapılmadı. Dinamik içerik ve üyelik gerektiren işlevler doğrulanmadı.

## Ana sayfayı nasıl derinleştirelim?

| Gözlem | The Kyiv Frontline için karar |
|---|---|
| Reuters ana sayfasında öne çıkan haberlerin ardından dört görselli haber ve ardından dört kısa piyasa başlığı var. | D manşetini aynen bırak. Hemen altına dört fotoğraflı haber, onun altına dört kısa ekonomi başlığı koy. İkinci satırda fotoğraf kullanma. |
| Reuters tek bir sayfada dünya bölgeleri, sektörler, spor dalları, yorum, video, ses ve fotoğraf için farklı sunumlar kullanıyor. | Her bölümü dört kartla tekrarlama. Savaşta zaman akışı, dünyada bölge bağlantıları, kültürde büyük görsel, analizde özet kullan. |
| Kyiv Post ana sayfasında haber, görüş, video, ekonomi, kültür, dünya ve ortaklık içerikleri ayrışıyor. | İçerik türünü konu etiketinden ayır. Bir ekonomi yazısı görüş olabilir. Bu iki bilgi de görünmeli. |
| Kyiv Post’un savaş sayfası konuyu öne çıkanlar, video ve güncel akış olarak ele alıyor. | “War in Ukraine” farklı masalardan haberleri bir araya getiren kalıcı dosya olsun. Kayıp verisinin tarihi ve kaynağı dosyada da görünür kalsın. |
| Kyiv Post’un Dünya ve Ekonomi sayfalarında alt kategorilere ve tüm haberlere geçiş var. | Okur hem seçilmiş haberleri hem de bölümün tamamını bulsun. Her seçimin paylaşılabilir URL’si olsun. |
| Reuters’ın [haber örneği](https://www.reuters.com/business/wall-st-futures-rise-chips-extend-rally-micron-results-awaited-2026-12-17/) özet, kaynak ve sonraki okumayı birleştiriyor. Kyiv Post’un haberinde konu bağlantıları, kısa giriş, paylaşım ve devam önerileri var. | Yazının başında hangi kategoriye ait olduğu ve ana fikir, sonunda kaynak ve ilgili okumalar olsun. |
| Kyiv Post’ta boş ilan sayfası, Reuters’ta ayrı araçlar ve ticari sayfalar da var. | Boş menüleri taşıma. Gerçek içerik, fiyat kaynağı veya işleyen hizmet gelene kadar ilgili modülü gizle. |

## GitHub’da görülen sorunlar

- [app.js](https://github.com/berkdemo/kyivfr/blob/main/app.js) içindeki home() manşeti ve dört kartı dizi konumuyla seçiyor. Alttaki “More from Ukraine” tüm kalan kayıtları kapsıyor. Kategori filtresi yok. “All news” tüm akışa gidiyor.
- Aynı dosyada kart başlıkları, kategori adları ve dakika bilgileri ayrı dizilerde. Metin uzunluğu 55 karakterden azsa ara başlık sayılıyor. İlgili yazılar sabit sıra numaralarıyla eşleştirilmiş.
- [stories.js](https://github.com/berkdemo/kyivfr/blob/main/stories.js) 10 örnek kayıt içeriyor. Beşli manşet ve dörtlü satırdan sonra bir kayıt kalıyor. 10 haberle dolu bir portal gösterme çabası tekrar üretir.
- [index.html](https://github.com/berkdemo/kyivfr/blob/main/index.html) ve [editorial.css](https://github.com/berkdemo/kyivfr/blob/main/editorial.css) birlikte çalışıyor. Görsel kimlik korunmalı. Eski kurallar ayıklanırken KF, kayıp tablosu ve footer ayrı ayrı test edilmeli.

## Kyiv Post bağlantı dökümü

İşaretler sayfada bulunan bölüm adlarını gösterir. İşaret bulunmaması o özelliğin kesin olarak olmadığı anlamına gelmez.

| Sayfa | Gözlenen yapı |
|---|---|
| [War in Ukraine](https://www.kyivpost.com/topic/war-in-ukraine) | Savaş dosyası · Featured, Featured Videos, Latest, POPULAR |
| [Ukraine](https://www.kyivpost.com/category/ukraine) | Ülke gündemi · Featured, POPULAR |
| [World](https://www.kyivpost.com/category/world) | Bölge seçkileri · All News, Featured, POPULAR |
| [North America](https://www.kyivpost.com/category/north-america) | World alt bölümü · Featured, POPULAR |
| [Latin America](https://www.kyivpost.com/category/latin-america) | World alt bölümü · POPULAR |
| [Europe](https://www.kyivpost.com/category/europe) | World alt bölümü · Featured, POPULAR |
| [Eastern Europe](https://www.kyivpost.com/category/eastern-europe) | World alt bölümü · Featured, POPULAR |
| [Middle East](https://www.kyivpost.com/category/middle-east) | World alt bölümü · POPULAR |
| [Africa](https://www.kyivpost.com/category/africa) | World alt bölümü |
| [Asia](https://www.kyivpost.com/category/asia) | World alt bölümü · POPULAR |
| [Economy](https://www.kyivpost.com/category/economics) | Sektör seçkileri · All News, Featured, POPULAR |
| [Business](https://www.kyivpost.com/category/business) | Economy alt bölümü · POPULAR |
| [Technology](https://www.kyivpost.com/category/technology) | Economy alt bölümü · POPULAR |
| [Finance](https://www.kyivpost.com/category/finance) | Economy alt bölümü · POPULAR |
| [Energy](https://www.kyivpost.com/category/energy) | Economy alt bölümü |
| [Agriculture](https://www.kyivpost.com/category/agriculture) | Economy alt bölümü |
| [Videos](https://www.kyivpost.com/videos) | Video dizini |
| [Podcasts](https://www.kyivpost.com/podcasts) | Program ve bölümler · Save on Spotify |
| [Analysis](https://www.kyivpost.com/analysis) | Analiz akışı · POPULAR |
| [Corruption Watch](https://www.kyivpost.com/category/corruption-watch) | Tematik inceleme · Featured |
| [Opinions](https://www.kyivpost.com/opinions) | Yazar ve görüş · POPULAR |
| [Culture](https://www.kyivpost.com/category/culture) | Kültür seçkisi · All News, Featured, POPULAR |
| [Reviews](https://www.kyivpost.com/category/reviews) | Kültür alt bölümü |
| [History](https://www.kyivpost.com/category/then-and-now) | Tarih akışı · Featured |
| [Sports](https://www.kyivpost.com/category/sport) | Spor akışı |
| [Classifieds](https://www.kyivpost.com/classifieds) | Boş kategori bildirimi |
| [Spotlight](https://www.kyivpost.com/category/biz-spotlight) | Ticari ortaklık alanı · All News |
| [Cartoons](https://www.kyivpost.com/category/cartoon) | Çizer imzalı içerik |
| [Haber örneği](https://www.kyivpost.com/post/93288) | Konu etiketleri ve haber · POPULAR, Read Next, Share, In brief |
| [Australia](https://www.kyivpost.com/category/australia) | World alt bölümü |
| [World – All News](https://www.kyivpost.com/category/world/all-news) | Dünya haber akışı · Featured, POPULAR |
| [Economy – All News](https://www.kyivpost.com/category/economics/all-news) | Ekonomi haber akışı · Featured, POPULAR |
| [News archive](https://www.kyivpost.com/news-archive) | Tarih arşivi |
| [Ukraine – All News](https://www.kyivpost.com/category/ukraine/all-news) | Ukrayna akışı · Featured, POPULAR |
| [Newsletter](https://www.kyivpost.com/pages/newsletter) | Bülten tanıtımı |
| [Analiz örneği](https://www.kyivpost.com/analysis/93120) | Analiz etiketi ve ara başlıklar · POPULAR, Read Next, Share, In brief |
| [Görüş örneği](https://www.kyivpost.com/opinion/93124) | Görüş etiketi · POPULAR, Read Next, Share, In brief |
| [Video örneği](https://www.kyivpost.com/videos/90973) | Video detay sayfası · POPULAR, Read Next |

## Reuters bağlantı dökümü

Alt sayfalar gezinme menüsündeki sıraya göre gruplandı. İkinci sütun her sayfanın rolünü ve sayfa gövdesinde saptanan belirli modülleri özetler. Finans araçları, kurumsal ve ticari sayfalar ayrı tutuldu.

| Sayfa | Tür ve bölüm işaretleri |
|---|---|
| [World](https://www.reuters.com/world/) | Dünya |
| [Africa](https://www.reuters.com/world/africa/) | Dünya |
| [Americas](https://www.reuters.com/world/americas/) | Dünya |
| [Asia Pacific](https://www.reuters.com/world/asia-pacific/) | Dünya |
| [China](https://www.reuters.com/world/china/) | Dünya |
| [Europe](https://www.reuters.com/world/europe/) | Dünya |
| [India](https://www.reuters.com/world/india/) | Dünya |
| [Iran War](https://www.reuters.com/world/iran/) | Dünya · Reuters Iran Briefing, Graphics, Latest videos, More coverage |
| [Israel and Hamas at War](https://www.reuters.com/world/israel-hamas/) | Dünya · More Coverage |
| [Japan](https://www.reuters.com/world/japan/) | Dünya · takip seçeneği |
| [Middle East](https://www.reuters.com/world/middle-east/) | Dünya · More coverage |
| [Reuters/Ipsos Polls](https://www.reuters.com/reuters-ipsos-polls/) | Dünya · Reuters Politics U.S., More coverage |
| [Ukraine and Russia at War](https://www.reuters.com/world/ukraine-russia-war/) | Dünya · More Coverage |
| [United Kingdom](https://www.reuters.com/world/uk/) | Dünya |
| [United States](https://www.reuters.com/world/us/) | Dünya |
| [Reuters NEXT](https://www.reuters.com/world/reuters-next/) | Dünya · Watch Now, More Coverage |
| [Business](https://www.reuters.com/business/) | İş dünyası |
| [Aerospace & Defense](https://www.reuters.com/business/aerospace-defense/) | İş dünyası |
| [Autos & Transportation](https://www.reuters.com/business/autos-transportation/) | İş dünyası · Reuters Auto File, Industry Insight, More Coverage |
| [Davos](https://www.reuters.com/business/davos/) | İş dünyası · Reuters Econ World, More coverage |
| [Energy](https://www.reuters.com/business/energy/) | İş dünyası · Reuters Power Up, Industry Insight, More Coverage |
| [Environment](https://www.reuters.com/business/environment/) | İş dünyası · Talking Points, The Wider Image, Graphics, Special Reports |
| [Finance](https://www.reuters.com/business/finance/) | İş dünyası |
| [Healthcare & Pharmaceuticals](https://www.reuters.com/business/healthcare-pharmaceuticals/) | İş dünyası · Reuters Health Rounds, More Coverage, Sponsored Content |
| [Media & Telecom](https://www.reuters.com/business/media-telecom/) | İş dünyası |
| [Retail & Consumer](https://www.reuters.com/business/retail-consumer/) | İş dünyası |
| [Future of Health](https://www.reuters.com/business/future-of-health/) | İş dünyası · Reuters Health Rounds, More coverage |
| [Future of Money](https://www.reuters.com/business/future-of-money/) | İş dünyası · Reuters On the Money, More coverage |
| [Take Five](https://www.reuters.com/business/take-five/) | İş dünyası · Reuters Econ World, More coverage |
| [World at Work](https://www.reuters.com/business/world-at-work/) | İş dünyası · Reuters Econ World, More coverage |
| [Markets](https://www.reuters.com/markets/) | Piyasalar · Markets Performance, Asian Markets, European Markets, U.S. Markets |
| [On the Money](https://www.reuters.com/markets/on-the-money/) | Piyasalar · Reuters On the Money, More Coverage |
| [Watchlist](https://www.reuters.com/markets/watchlist/) | Piyasalar · veri aracı |
| [Asian Markets](https://www.reuters.com/markets/asia/) | Piyasalar · takip seçeneği |
| [Carbon Markets](https://www.reuters.com/markets/carbon/) | Piyasalar · More Carbon Markets News |
| [Commodities](https://www.reuters.com/markets/commodities/) | Piyasalar |
| [Currencies](https://www.reuters.com/markets/currencies/) | Piyasalar · Markets Performance |
| [Deals](https://www.reuters.com/markets/deals/) | Piyasalar · More Markets Deals News |
| [Emerging Markets](https://www.reuters.com/markets/emerging/) | Piyasalar · More Emerging Markets News |
| [ETFs](https://www.reuters.com/markets/etf/) | Piyasalar |
| [European Markets](https://www.reuters.com/markets/europe/) | Piyasalar · takip seçeneği |
| [Funds](https://www.reuters.com/markets/funds/) | Piyasalar |
| [Econ World](https://www.reuters.com/markets/econ-world/) | Piyasalar · Reuters Econ World, More content |
| [Global Market Data](https://www.reuters.com/markets/global-market-data/) | Piyasalar · veri aracı |
| [Rates & Bonds](https://www.reuters.com/markets/rates-bonds/) | Piyasalar · Markets Performance |
| [Stocks](https://www.reuters.com/markets/stocks/) | Piyasalar |
| [U.S. Markets](https://www.reuters.com/markets/us/) | Piyasalar · takip seçeneği |
| [Wealth](https://www.reuters.com/markets/wealth/) | Piyasalar · takip seçeneği |
| [Portfolio](https://www.reuters.com/markets/portfolio/) | Piyasalar · veri aracı |
| [Stock Screener](https://www.reuters.com/markets/stock-screener/) | Piyasalar · veri aracı |
| [Sustainability](https://www.reuters.com/sustainability/) | Sürdürülebilirlik · Reuters Sustainable Switch, Talking Points, Industry Insight, Climate Change |
| [Boards, Policy & Regulation](https://www.reuters.com/sustainability/boards-policy-regulation/) | Sürdürülebilirlik · Reuters Sustainable Finance, Industry Insight, Sponsored Content, ESG Regulation |
| [Climate & Energy](https://www.reuters.com/sustainability/climate-energy/) | Sürdürülebilirlik · Reuters Sustainable Switch, Industry Insight, Clean Energy, Climate Change |
| [Land Use & Biodiversity](https://www.reuters.com/sustainability/land-use-biodiversity/) | Sürdürülebilirlik · Reuters Sustainable Switch, Industry Insight, Sponsored Content, Deforestation |
| [Society & Equity](https://www.reuters.com/sustainability/society-equity/) | Sürdürülebilirlik · Reuters Sustainable Switch, Industry Insight, Sponsored Content, Diversity & Inclusion |
| [Sustainable Finance & Reporting](https://www.reuters.com/sustainability/sustainable-finance-reporting/) | Sürdürülebilirlik · Reuters Sustainable Switch, Industry Insight, Sponsored Content, ESG Investors |
| [The Switch](https://www.reuters.com/sustainability/the-switch/) | Sürdürülebilirlik · Reuters Sustainable Switch, More coverage |
| [Reuters Impact](https://www.reuters.com/sustainability/reuters-impact/) | Sürdürülebilirlik · Reuters Sustainable Switch, Ethical Corporation Magazine, Industry Insight, Climate Change |
| [COP31](https://www.reuters.com/sustainability/cop/) | Sürdürülebilirlik · Reuters Sustainable Switch, Industry Insight, More coverage |
| [Legal](https://www.reuters.com/legal/) | Hukuk · The Daily Docket, Our Columnists, U.S. Supreme Court, Litigation |
| [Government](https://www.reuters.com/legal/government/) | Hukuk · The Daily Docket, Our Columnists, Civil Rights, Public Policy |
| [Legal Industry](https://www.reuters.com/legal/legalindustry/) | Hukuk · The Daily Docket, Our Columnists, Billable Hours, People Moves |
| [Litigation](https://www.reuters.com/legal/litigation/) | Hukuk · The Daily Docket, Our Columnists, Antitrust, Appellate |
| [Transactional](https://www.reuters.com/legal/transactional/) | Hukuk · The Daily Docket, Our Columnists, Capital Markets, Corporate Governance |
| [US Supreme Court](https://www.reuters.com/legal/us-supreme-court/) | Hukuk · The Daily Docket, Our Columnists, Opinions, Analysis |
| [Commentary](https://www.reuters.com/commentary/) | Yorum · Reuters Open Interest, Reuters Breakingviews |
| [Breakingviews](https://www.reuters.com/commentary/breakingviews/) | Yorum · Podcasts, More from Breakingviews |
| [ROI: Reuters Open Interest](https://www.reuters.com/commentary/reuters-open-interest/) | Yorum · More coverage |
| [Technology](https://www.reuters.com/technology/) | Teknoloji |
| [Artificial Intelligence](https://www.reuters.com/technology/artificial-intelligence/) | Teknoloji · More Coverage |
| [Cybersecurity](https://www.reuters.com/technology/cybersecurity/) | Teknoloji |
| [Space](https://www.reuters.com/technology/space/) | Teknoloji |
| [Disrupted](https://www.reuters.com/technology/disrupted/) | Teknoloji · More coverage |
| [Investigations](https://www.reuters.com/investigations/) | Araştırma · The Age of Heat Storms, The Age of Heat Storms, More Investigations |
| [Sports](https://www.reuters.com/sports/) | Spor · Reuters Inside Track |
| [Athletics](https://www.reuters.com/sports/athletics/) | Spor |
| [Baseball](https://www.reuters.com/sports/baseball/) | Spor |
| [Basketball](https://www.reuters.com/sports/basketball/) | Spor |
| [Cricket](https://www.reuters.com/sports/cricket/) | Spor |
| [Cycling](https://www.reuters.com/sports/cycling/) | Spor |
| [Formula 1](https://www.reuters.com/sports/formula1/) | Spor |
| [Golf](https://www.reuters.com/sports/golf/) | Spor |
| [NFL](https://www.reuters.com/sports/nfl/) | Spor |
| [NHL](https://www.reuters.com/sports/nhl/) | Spor |
| [Soccer](https://www.reuters.com/sports/soccer/) | Spor |
| [Tennis](https://www.reuters.com/sports/tennis/) | Spor |
| [Science](https://www.reuters.com/science/) | Bilim |
| [Lifestyle](https://www.reuters.com/lifestyle/) | Yaşam |
| [Culture Current](https://www.reuters.com/lifestyle/culture-current/) | Yaşam · More coverage |
| [City Memo](https://www.reuters.com/city-memo/) | Kent · More coverage |
| [Graphics](https://www.reuters.com/graphics/) | Grafik · More Graphics |
| [Chart of the Week](https://www.reuters.com/chart-of-the-week/) | Grafik · More coverage |
| [Pictures](https://www.reuters.com/pictures/) | Fotoğraf · The Wider Image |
| [Wider Image](https://www.reuters.com/wider-image/) | Görsel dosya · More of The Wider Image, Series, More Coverage |
| [Shows](https://www.reuters.com/podcasts/) | Podcast · Reuters World News, Reuters Morning Bid, Reuters Econ World, On Assignment |
| [Reuters World News](https://www.reuters.com/podcasts/reuters-world-news/) | Podcast |
| [Reuters Econ World](https://www.reuters.com/podcasts/reuters-econ-world/) | Podcast |
| [On Assignment](https://www.reuters.com/podcasts/on-assignment/) | Podcast |
| [Viewsroom](https://www.reuters.com/podcasts/viewsroom/) | Podcast |
| [The Big View Podcast](https://www.reuters.com/podcasts/the-big-view/) | Podcast |
| [Live](https://www.reuters.com/live/) | Canlı yayın · Current and previous coverage |
| [Fact Check](https://www.reuters.com/fact-check/) | Doğrulama · Reuters |
| [Video](https://www.reuters.com/video/) | Video · Up next in Home (25 videos), Up next in Home (25 videos), Reuters Media, Sports |
| [Media Center](https://www.reuters.com/media-center/) | Basın merkezi · Announcements, Awards, Inside the Newsroom, People News |
| [Announcements](https://www.reuters.com/media-center/announcements/) | Basın merkezi |
| [Awards](https://www.reuters.com/media-center/awards/) | Basın merkezi |
| [Inside the Newsroom](https://www.reuters.com/media-center/inside-the-newsroom/) | Basın merkezi |
| [People News](https://www.reuters.com/media-center/people-news/) | Basın merkezi |
| [Sponsored Content](https://www.reuters.com/sponsored/) | Ticari içerik |
| [Reuters Plus](https://www.reuters.com/sponsored/reuters-plus/) | Ticari içerik |
| [Press Releases](https://www.reuters.com/press-releases/) | Ticari içerik |
| [Authors](https://www.reuters.com/sitemap/authors/) | Dizin ve arşiv |
| [Topic Sitemap](https://www.reuters.com/sitemap/topics/) | Dizin ve arşiv |
| [Archive](https://www.reuters.com/archive/) | Dizin ve arşiv · Archive |
| [Article Sitemap](https://www.reuters.com/sitemap/) | Dizin ve arşiv · Sitemap |

