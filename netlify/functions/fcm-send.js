// netlify/functions/fcm-send.js
// Envía notificaciones FCM a todos los tokens guardados en Firestore
// Se llama desde un cron job (Netlify Scheduled Functions) a las 9am Honduras (UTC-6 = 15:00 UTC)

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

// Service Account embebido (generado desde Firebase Console)
const SERVICE_ACCOUNT = {
  type: "service_account",
  project_id: "eunoia-shop-hn",
  private_key_id: "94d4fb6c945e0ce9562f07d61b9b17bd9b330baa",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvwIBADANBgkqhkiG9w0BAQEFAASCBKkwggSlAgEAAoIBAQC9uqPXmRwnizru\nwfPd+vnciUUB7zVjE4ugZArCMwL0yEW3G5N/2nGQ1/UDvo6XBX7p3kLmGP5+mUb+\nSqDpbL3DeDIPoCCd7ll1Br6w6Hhy1F+fXiObXax57Gft7uhEFjNFJ9xu6d0ra0Cf\nKx5o4QvZ1ZajxP/CN2ath4mXphpf5DvxUu1wWYZk4Z7NfobJ1ByIuod2sTAtQuMx\nMoGPy32zET1AdFB6l//S3rk/RsjVewHnoLydqMXa3EAT0BCcxZmNtFq16nIv2tRA\nxLXr5aT7sU+vJAvzkdZ2j2NpealkoEW/bBN60GTIWtLF/nRkyQfM73xt2szmQ/bv\nxXtzSaZPAgMBAAECggEAEMKzpaCnfZDNqHjmz7XTq9lOiNC2cSWxYH5l+ujhunkU\nu4vKmHFWNfr18Jo9Y3b/Uq6pT0Vm+g0VWfKCy4wpKWLtXTcCmqELMwzg/KTUuyQq\nvFvnHlsEmRK6zaicySMC7XmLfhrXyHWllEoNWiuDTf+R2q7U/zXAstS14XkxfEX4\nutlfiMKEUTmDxANYZU8UV5bzOncLL7FfPH0ZfGDb4uY2nYhzlxvEKUQw9sa6LlPX\n/ccRYTfP8vHM8/S6vf6uqr+QdVpN5hBPV6OBLDzU24fFBHv8C3kDmRPhiDc1qAES\nh2OI9feAgLsldBGV3ZPgUsAbWO/Z1rRg2Mp174cfsQKBgQDu7+oE9AWcH+CZdxAu\nsNaqq4GY3HRykWiMWJeuMRiyolNwPG8/bSnI3ecsysOPdZMczDzDUTD59vNAK+le\npyjlXvi4n8FimWRvN8U7KK/JGwSwkXAkgHrPAb5pfMh/yYZjwFMlmJv3s4lcpvc4\nAOZDituM6vOgUXnhot+hlAT58QKBgQDLRyMSLWV9BLJE4KxzyxnkcpPrKEDeTCtk\n2OZDPgzgKwZLqs6bUcaYMNg7bVdAUH6qBsKdjkzPJqsTrpvTSjRXnYLII8o/FWzZ\nBWxO7os3riZOrBtOercHXSN1xl3ROg38mGX2rtM8f2B/mLE8Hh8KRY1U7GBRuMub\nQFOLvU5kPwKBgQDcFpO6MkhEkjxhQAHg8DUcClSayF5e9b+WnzhAVKsKSGmRFann\ng5cclgIOCUtvhn6W5S4HP29coHNaJdiVvmX2Oa/i6AzK1L5lj7qWDpk1JjUAq0bf\n6JS2v0V0h2NsCeZHVe2A0PzBglfBx24q4PE5P9uSBw2YG9Sn2U4i2GRpEQKBgQDE\nEP02zyqQhzMbVEmB9mgm/IzHyK+ouncwcjTGrtbkcRtFaJ6XGS0gJhyqVTBPDFTf\n0l1scpCLTZS9CzGpfm02BOrb+AlfB19Rg/WPvG3zarnwL/i2nY5kP+Wv94EOCZzs\nAmJ2qPF97K465CAvCC6QTb2gJ85PhJp+SHFM2279KQKBgQCudp90pLYUYWJxKugq\n5FFdyCODsyfeokV2naVszAE9nq0M/kwAIWuRFS4YTNZWaee3r+VECGio3dU67k/S\ndlFR8F3gvdJZh13AUp9INx5IYMAo6Syot111zD8BNWH8KsxRQnbhQVQoAyQfAfyC\nsGvWqS/g3y168eeoypZ5oVhV0Q==\n-----END PRIVATE KEY-----\n",
  client_email: "firebase-adminsdk-fbsvc@eunoia-shop-hn.iam.gserviceaccount.com",
  client_id: "112363084607868493433",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-fbsvc%40eunoia-shop-hn.iam.gserviceaccount.com",
  universe_domain: "googleapis.com"
};

// Inicializar Firebase Admin (solo una vez)
if (!getApps().length) {
  initializeApp({ credential: cert(SERVICE_ACCOUNT) });
}
const db = getFirestore();

// Cron: todos los días a las 9:00 AM Honduras (UTC-6 → 15:00 UTC)
exports.handler = async (event) => {
  try {
    // 1. Obtener pedidos "En Camino"
    const pedidosSnap = await db.collection('pedidos')
      .where('estado', '==', 'En Camino')
      .get();

    if (pedidosSnap.empty) {
      return { statusCode: 200, body: JSON.stringify({ ok: true, msg: 'Sin pedidos en camino' }) };
    }

    const pedidos = pedidosSnap.docs.map(d => d.data());
    const count = pedidos.length;
    const nombres = pedidos.slice(0, 3).map(p => p.nombre?.split(' ')[0] || 'Cliente');
    const body = count === 1
      ? `Escríbele a ${nombres[0]}`
      : `${nombres.slice(0, 2).join(', ')}${count > 2 ? ` y ${count - 2} más` : ''}`;

    // 2. Obtener todos los FCM tokens guardados en Firestore
    const tokensSnap = await db.collection('fcm_tokens').get();
    if (tokensSnap.empty) {
      return { statusCode: 200, body: JSON.stringify({ ok: true, msg: 'Sin tokens registrados' }) };
    }

    const tokens = tokensSnap.docs.map(d => d.data().token).filter(Boolean);
    if (!tokens.length) {
      return { statusCode: 200, body: JSON.stringify({ ok: true, msg: 'Sin tokens válidos' }) };
    }

    // 3. Enviar notificación a todos los tokens
    const messaging = getMessaging();
    const message = {
      notification: {
        title: `ARK 📦 — ${count} pendiente${count !== 1 ? 's' : ''}`,
        body: body + ' (9:00 AM)',
      },
      webpush: {
        notification: {
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: 'seg-manana',
          renotify: true,
          vibrate: [200, 100, 200],
          requireInteraction: false,
          click_action: '/'
        },
        fcmOptions: { link: '/' }
      },
      tokens: tokens
    };

    const response = await messaging.sendEachForMulticast(message);

    // 4. Limpiar tokens inválidos
    const tokensToDelete = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        const code = resp.error?.code;
        if (code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered') {
          tokensToDelete.push(tokensSnap.docs[idx].id);
        }
      }
    });

    if (tokensToDelete.length > 0) {
      const batch = db.batch();
      tokensToDelete.forEach(id => batch.delete(db.collection('fcm_tokens').doc(id)));
      await batch.commit();
    }

    return {
      statusCode: 200,
      body: JSON.stringify({
        ok: true,
        enviados: response.successCount,
        fallidos: response.failureCount,
        tokensLimpiados: tokensToDelete.length
      })
    };

  } catch (err) {
    console.error('FCM error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
