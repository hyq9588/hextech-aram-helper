const VALID_TYPES = new Set(["setup", "portable", "lanzou"]);

function getKv(context) {
  if (context && context.env && context.env.DL_KV) return context.env.DL_KV;
  if (typeof DL_KV !== "undefined") return DL_KV;
  if (typeof globalThis !== "undefined" && globalThis.DL_KV) return globalThis.DL_KV;
  return null;
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "https://hextech-aram.top",
    },
  });
}

export async function onRequestGet(context) {
  const kv = getKv(context);
  if (!kv) {
    return jsonResp({
      kv_ready: false,
      setup: 0,
      portable: 0,
      lanzou: 0,
      total: 0,
      hint: "请在 EdgeOne Pages 控制台绑定 KV 命名空间，变量名填 DL_KV",
    });
  }

  const [s, p, l] = await Promise.all([
    kv.get("dl_setup"),
    kv.get("dl_portable"),
    kv.get("dl_lanzou"),
  ]);
  const setup = parseInt(s || "0", 10) || 0;
  const portable = parseInt(p || "0", 10) || 0;
  const lanzou = parseInt(l || "0", 10) || 0;

  return jsonResp({
    kv_ready: true,
    setup,
    portable,
    lanzou,
    total: setup + portable + lanzou,
  });
}

export async function onRequestPost(context) {
  const url = new URL(context.request.url);
  const type = (url.searchParams.get("type") || "").toLowerCase();
  if (!VALID_TYPES.has(type)) {
    return jsonResp({ ok: false, error: "invalid type" }, 400);
  }

  const kv = getKv(context);
  if (!kv) {
    return jsonResp({ ok: false, kv_ready: false }, 200);
  }

  const key = "dl_" + type;
  const cur = parseInt((await kv.get(key)) || "0", 10) || 0;
  const next = cur + 1;
  await kv.put(key, String(next));

  return jsonResp({ ok: true, type, count: next });
}
