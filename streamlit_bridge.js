console.log("[V&S Bridge] Cargado en Streamlit");
console.log("[V&S Bridge] chrome:", globalThis.chrome);
console.log("[V&S Bridge] runtime:", globalThis.chrome?.runtime);
console.log("[V&S Bridge] URL:", window.location.href);

window.addEventListener("message", (event) => {

    if (event.origin !== window.location.origin) {
        return;
    }

    if (
        !event.data ||
        event.data.type !== "VS_ABRIR_COMPRA"
    ) {
        return;
    }

    const codigo = String(
        event.data.codigo || ""
    ).trim();

    if (!codigo) {
        console.warn(
            "[V&S Bridge] No se recibió código"
        );
        return;
    }

    if (!/^\d+-\d+-COT\d+$/.test(codigo)) {
        console.warn(
            "[V&S Bridge] Código inválido:",
            codigo
        );
        return;
    }

    console.log(
        "[V&S Bridge] Enviando compra:",
        codigo
    );

    if (!globalThis.chrome?.runtime?.sendMessage) {
        console.error(
            "[V&S Bridge] chrome.runtime no está disponible. " +
            "El archivo no está ejecutándose en el contexto de la extensión."
        );
        return;
    }

    globalThis.chrome.runtime.sendMessage(
        {
            type: "ABRIR_COMPRA_AGIL",
            codigo: codigo
        },
        (respuesta) => {

            if (globalThis.chrome.runtime.lastError) {
                console.error(
                    "[V&S Bridge] Error:",
                    globalThis.chrome.runtime.lastError.message
                );
                return;
            }

            console.log(
                "[V&S Bridge] Respuesta:",
                respuesta
            );
        }
    );
});