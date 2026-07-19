import express, { Request, Response } from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

// Lazy load Gemini client to avoid startup crashes if API key is not immediately available
let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
    }
    geminiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return geminiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON request body parser with limit to handle image transfers (base64)
  app.use(express.json({ limit: '10mb' }));

  // API Route: Multi-modal Metallurgy & Microstructure Analysis
  app.post('/api/analyze-microstructure', async (req: Request, res: Response): Promise<void> => {
    try {
      const {
        materialId,
        materialName,
        category,
        application,
        porosityRatio,
        poreCount,
        maxPoreDiameter,
        averagePoreDiameter,
        grainSize,
        imageBuffer, // base64 representation of the processed image
      } = req.body;

      // Constructing prompt
      const promptText = `
        Sen havacılık ve uzay sanayii için mikroyapısal kalite kontrol ve metalurji uzmanı bir yapay zekasın.
        Görüntü işleme yazılımımız tarafından analiz edilen şu mikroyapısal verileri incele ve detaylı teknik analiz raporu oluştur.

        --- MALZEME BİLGİLERİ ---
        Malzeme Adı: ${materialName}
        Kategori: ${category}
        Kritik Uygulama Alanı: ${application}

        --- GÖRÜNTÜ İŞLEME SENSÖR ÖLÇÜMLERİ ---
        Hesaplanan Toplam Porozite Oranı: %${porosityRatio}
        Tespit Edilen Gözenek Sayısı: ${poreCount} adet
        En Büyük Gözenek Çapı: ${maxPoreDiameter} mikrometre (µm)
        Ortalama Gözenek Çapı: ${averagePoreDiameter} mikrometre (µm)
        Ortalama Tane Boyutu: ${grainSize} µm

        Görevin:
        1. Malzemenin mikroyapısal durumunu ("structuralState") bilimsel terimlerle tanımla.
        2. Tespit edilen kusurların (porozite tipi: keyhole, gaz sızıntısı, erime eksikliği, delaminasyon vb.) kök nedenini teşhis et ("defectDiagnosis").
        3. Bu mikro kusurların malzemenin mekanik dayanıklılığına, yorulma ömrüne (fatigue life) ve uzay-havacılık zorlu ortam koşullarına dayanımına etkisini değerlendir ("mechanicalDegradation").
        4. Bu gözenekleri azaltmak, tane yapısını iyileştirmek veya ısıtma/basınç (HIP, tavlama, otoklav ayarı) süreçlerini optimize etmek için spesifik imalat süreci tavsiyeleri sun ("manufacturingAdjustment").
        5. Malzemenin havacılık/uzay güvenliği derecelendirmesini yap ("aerospaceSafetyRating"). Şu seçeneklerden birini seç:
           - "UÇUŞA UYGUN (FLIGHT READY)" (Porozite limit altındaysa ve kritik hata yoksa)
           - "KISITLI KULLANIM (RESTRICTED)" (Porozite sınıra yakınsa, belirli koşullarda veya ikincil parçalarda kullanılabilir)
           - "YAPISAL ARIZA RİSKİ (STRUCTURAL FAILURE RISK)" (Porozite limitin çok üstündeyse veya kritik mikro-çatlak varsa)
        6. Analize olan güven skorunu (1-100 arası tamsayı) ver ("confidenceScore").

        Lütfen yanıtı Türkçe olarak ve teknik olarak son derece yetkin, akademik düzeyde hazırla.
      `;

      try {
        const ai = getGeminiClient();

        const contents: any[] = [];

        // If base64 image data is supplied, include it as inline data for multimodal processing
        if (imageBuffer && typeof imageBuffer === 'string' && imageBuffer.startsWith('data:image')) {
          const base64Data = imageBuffer.replace(/^data:image\/\w+;base64,/, '');
          const mimeTypeMatch = imageBuffer.match(/^data:(image\/\w+);base64,/);
          const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg';

          contents.push({
            inlineData: {
              mimeType: mimeType,
              data: base64Data,
            },
          });
        }

        contents.push(promptText);

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                structuralState: {
                  type: Type.STRING,
                  description: 'Malzemenin mikroyapısal durumu ve genel faz yapısı analizi.',
                },
                defectDiagnosis: {
                  type: Type.STRING,
                  description: 'Tespit edilen kusurların, gözeneklerin metalurjik sınıflandırması ve kök nedenleri.',
                },
                mechanicalDegradation: {
                  type: Type.STRING,
                  description: 'Kusurların çekme dayanımı, tokluk, yorulma ömrü ve dinamik yüklere etkisi.',
                },
                manufacturingAdjustment: {
                  type: Type.STRING,
                  description: 'Üretim veya işlem parametreleri (sıcaklık, lazer gücü, basınç, HIP vb.) için optimizasyon tavsiyeleri.',
                },
                aerospaceSafetyRating: {
                  type: Type.STRING,
                  description: 'Havacılık uçuş güvenliği derecelendirmesi: "UÇUŞA UYGUN (FLIGHT READY)", "KISITLI KULLANIM (RESTRICTED)", "YAPISAL ARIZA RİSKİ (STRUCTURAL FAILURE RISK)".',
                },
                confidenceScore: {
                  type: Type.INTEGER,
                  description: 'Analizin güven skoru (1-100).',
                },
              },
              required: [
                'structuralState',
                'defectDiagnosis',
                'mechanicalDegradation',
                'manufacturingAdjustment',
                'aerospaceSafetyRating',
                'confidenceScore',
              ],
            },
          },
        });

        const textOutput = response.text;
        if (!textOutput) {
          throw new Error('Gemini API returned empty text response.');
        }

        const parsedResult = JSON.parse(textOutput.trim());
        res.json({ success: true, analysis: parsedResult, mode: 'live' });
      } catch (geminiError: any) {
        console.warn('Gemini API failure, falling back to simulated analysis model:', geminiError.message);

        // Fail-safe metallurgical simulation engine if API key is missing or quota is exceeded
        const simulatedReports: Record<string, any> = {
          ti_6al_4v: {
            structuralState: `Mikroyapı, Widmanstätten veya sepet örgüsü şeklinde ince iğnemsi acicular alfa prime (α') martensit fazlarından oluşmaktadır. Tane yapıları katman sınırlarına dik olarak epitaksiyel büyüme göstermektedir.`,
            defectDiagnosis: `Hesaplanan %${porosityRatio} porozite değeri, çoğunlukla SLM prosesinde aşırı lazer gücü (Marangoni konveksiyonu) veya çok düşük tarama hızının neden olduğu "Keyhole" tipi küresel gaz gözeneklerini göstermektedir. Ayrıca, ${maxPoreDiameter} µm'lik en büyük pore boyutu kritik düzeydedir.`,
            mechanicalDegradation: `Yüksek boyuttaki bu küresel gözenekler gerilme yığılması (stress concentration) bölgeleri oluşturur. Özellikle döngüsel yükler altında mikro çatlakların çekirdeklenmesini tetikler ve malzemenin yüksek çevrimli yorulma dayanımını (HCF) %40'a varan oranda baltalayabilir.`,
            manufacturingAdjustment: `Volumetrik enerji yoğunluğunun (VED) azaltılması, lazer gücünün stabilize edilmesi ve üretim sonrasında 920°C sıcaklıkta 2 saat boyunca 100 MPa basınç altında Sıcak İzostatik Presleme (HIP) uygulanması önerilir.`,
            aerospaceSafetyRating: porosityRatio > 0.2 ? 'YAPISAL ARIZA RİSKİ (STRUCTURAL FAILURE RISK)' : 'KISITLI KULLANIM (RESTRICTED)',
            confidenceScore: 88,
          },
          inconel_718: {
            structuralState: `Östenitik nikel zengini gama (γ) matrisi içerisinde yer yer tane sınırlarında delta (δ) fazı iğneleri çökelmiştir. Yüksek sıcaklık stresleri tane yapılarında kaymalara sebep olmuştur.`,
            defectDiagnosis: `Tane sınırlarında ${poreCount} adet mikro-sürünme boşluğu (cavitation voids) ve yüksek sıcaklık difüzyon gözenekleri tespit edilmiştir. Bu durum, malzemenin ekstrem mekanik yük altında sürünme (creep) sınırına ulaştığının işaretidir.`,
            mechanicalDegradation: `Tane sınırlarındaki boşluklar, yüksek sıcaklıkta tane sınırı kaymasını (grain boundary sliding) kolaylaştırır. Bu boşlukların birleşmesi, mikroskobik çatlak ilerlemelerine yol açarak süperalaşımın ani ve gevrek türbin kanatçığı kırılmalarına yol açma riskini artırır.`,
            manufacturingAdjustment: `Üretim sonrası vakumlu fırında 1095°C'de çözeltiye alma ve ardından iki aşamalı (720°C ve 620°C) yaşlandırma (aging) ısıl işlemi yapılması, tane sınırı kararlılığını artıracak ve delta fazını çözerek sürünme direncini geri kazandıracaktır.`,
            aerospaceSafetyRating: porosityRatio > 0.1 ? 'YAPISAL ARIZA RİSKİ (STRUCTURAL FAILURE RISK)' : 'KISITLI KULLANIM (RESTRICTED)',
            confidenceScore: 85,
          },
          cfrp_composite: {
            structuralState: `Polimer matrisli mikroyapıda karbon fiber iplikçiklerin çapraz örgü oryantasyonları izlenmektedir. Elyaf-reçine arayüzünde bağ zayıflığı göze çarpmaktadır.`,
            defectDiagnosis: `Tespit edilen %${porosityRatio} oranındaki boşluklar, karbon fiber tabakaları arasındaki (inter-laminar) sıkışmış hava ceplerini ve reçine emilim yetersizliklerini (delaminasyon boşlukları) göstermektedir. Genellikle otoklav kürlemesindeki vakum yetersizliğinden kaynaklanır.`,
            mechanicalDegradation: `Katmanlar arası boşluklar, kompozit malzemenin basma (compression) ve kayma (interlaminar shear strength - ILSS) dayanımlarını ciddi biçimde zayıflatır. Dinamik bükülme altında delaminasyon çatlakları hızla ilerleyerek kanat yapısal bütünlüğünü bozabilir.`,
            manufacturingAdjustment: `Otoklav kürleme döngüsünde ön-vakum aşamasının uzatılması, maksimum kürlenme basıncının 7 bar seviyesine çıkarılması ve epoksi viskozitesinin düşürülmesi için sıcaklık artış hızının optimize edilmesi tavsiye edilmektedir.`,
            aerospaceSafetyRating: porosityRatio > 1.0 ? 'YAPISAL ARIZA RİSKİ (STRUCTURAL FAILURE RISK)' : 'UÇUŞA UYGUN (FLIGHT READY)',
            confidenceScore: 90,
          },
          alli_2195: {
            structuralState: `Dinamik rekristalizasyon nedeniyle kaynak dikişi arayüzünde ince ve horizontal yönde uzamış taneler gözlemlenmektedir. Al3Li faz çökelmeleri matrise mukavemet kazandırmıştır.`,
            defectDiagnosis: `FSW kaynak dikişinde sıkışmış %${porosityRatio} hidrojen kaynaklı mikro gaz porozitesi gözlenmektedir. Atmosferik nemin kaynak esnasında reaksiyona girmesi veya plaka yüzeyindeki oksit tabakası ana sebeptir.`,
            mechanicalDegradation: `Mikro gözenekler, kriyojenik sıvı hidrojen veya oksijen tanklarında sızdırmazlık riskini yükseltir. Düşük sıcaklıklarda bu gözenekler gevrek kırılma başlangıç noktaları oluşturabilir.`,
            manufacturingAdjustment: `Kaynak öncesinde plakaların kimyasal dağlama (etching) ile temizlenmesi, kaynak takımı devir/ilerleme oranının optimize edilmesi ve nem alıcı koruyucu gaz perdesi kullanılması gerekmektedir.`,
            aerospaceSafetyRating: porosityRatio > 0.15 ? 'KISITLI KULLANIM (RESTRICTED)' : 'UÇUŞA UYGUN (FLIGHT READY)',
            confidenceScore: 87,
          }
        };

        const fallbackReport = simulatedReports[materialId] || {
          structuralState: 'Mikroyapıda faz heterojenliği ve amorf-kristal karma yapısı gözlenmektedir.',
          defectDiagnosis: 'Tespit edilen porozite ve tane yapısı imalat parametrelerindeki termal dalgalanmalara veya kirlenmeye işaret etmektedir.',
          mechanicalDegradation: 'Gözenekler stres yoğunlaştırıcı etki yaparak malzemenin akma ve çekme dayanımlarında düşüşe neden olabilir.',
          manufacturingAdjustment: 'Proses sıcaklığı, soğuma hızı kontrolü ve üretim sonrası tavlama işlemleri yeniden kalibre edilmelidir.',
          aerospaceSafetyRating: 'KISITLI KULLANIM (RESTRICTED)',
          confidenceScore: 75,
        };

        // Delay slightly to feel like real server-side heavy process
        await new Promise((resolve) => setTimeout(resolve, 1500));
        res.json({
          success: true,
          analysis: fallbackReport,
          mode: 'simulated',
          message: 'Laboratory simulation engines loaded (Gemini key not provided or busy).',
        });
      }
    } catch (e: any) {
      console.error('Server side error:', e);
      res.status(500).json({ success: false, error: e.message });
    }
  });

  // Vite development vs production asset server
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running securely on http://localhost:${PORT}`);
  });
}

startServer();
