const botonLeerCompra = document.querySelector("#btnLeerCompra");
const resultado = document.querySelector("#resultado");
const btnGenerarPdf = document.querySelector("#btnGenerarPdf");

let codigoCompraActual = null;
let organismoCompraActual = null;
let rutOrganismoActual = null;
let regionCompraActual = null;


async function obtenerPestanaCompraAgil() {

    const almacenamiento =
        await chrome.storage.local.get(
            "ultimaCompraDetectada"
        );

    const ultimaCompra =
        almacenamiento.ultimaCompraDetectada;

    if (ultimaCompra?.tabId != null) {
        try {
            const tab = await chrome.tabs.get(
                ultimaCompra.tabId
            );

            if (
                tab?.id &&
                tab.url?.startsWith(
                    "https://compra-agil.mercadopublico.cl/"
                )
            ) {
                return tab;
            }
        } catch (error) {
            console.warn(
                "[V&S SidePanel] La pestaña guardada ya no existe"
            );
        }
    }

    const tabs = await chrome.tabs.query({
        url: [
            "https://compra-agil.mercadopublico.cl/resumen-cotizacion/*"
        ]
    });

    if (tabs.length === 0) {
        return null;
    }

    return tabs[tabs.length - 1];
}


const logoVS = "data:image/png;base64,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";

botonLeerCompra.addEventListener("click", async () => {

    const tab = await obtenerPestanaCompraAgil();

    if (!tab?.id) {
        codigoCompraActual = null;

        resultado.textContent =
            "No hay una Compra Ágil abierta.";

        return;
    }

    const respuestas = await chrome.scripting.executeScript({
        target: {
            tabId: tab.id,
            allFrames: true
        },

        func: () => {

            const titulos = [...document.querySelectorAll("h2")];

            const tituloCompra = titulos.find(titulo =>
                titulo.textContent.includes("Detalle de la cotización")
            );

            const coincidenciaCodigo = tituloCompra
                ? tituloCompra.textContent.match(/\d+-\d+-COT\d+/)
                : null;

            const codigo = coincidenciaCodigo
                ? coincidenciaCodigo[0]
                : null;

            const enlaceOrganismo = document.querySelector(
                'a[href*="comprador.mercadopublico.cl/ficha/"]'
            );

            const organismo = enlaceOrganismo
                ? enlaceOrganismo.textContent.trim()
                : null;

            const rutOrganismo = enlaceOrganismo
                ? enlaceOrganismo.href.split("/ficha/")[1].split(/[?#]/)[0]
                : null;
            
            const textoPagina = document.body.innerText;

            const coincidenciaRegion = textoPagina.match(/Región[^\n]*/i);

            const region = coincidenciaRegion
                ? coincidenciaRegion[0].trim()
                : null;


            const labels = [...document.querySelectorAll("label")];

            const valoresUnitarios = labels.filter(
                label => label.innerText.trim() === "Valor unitario"
            );

            const productos = valoresUnitarios.map(label => {

                let item = label;

                while (item) {

                    const texto = item.innerText;

                    if (
                        texto.includes("Cantidad") &&
                        texto.includes("Valor unitario") &&
                        texto.includes("Subtotal")
                    ) {

                        const lineas = texto
                            .split("\n")
                            .map(linea => linea.trim())
                            .filter(linea => linea !== "");

                        const indiceCantidad = lineas.indexOf("Cantidad");

                        const bloqueInput = label.closest(".MuiGrid-item");
                        const input = bloqueInput
                            ? bloqueInput.querySelector("input")
                            : null;

                        return {
                            nombre: lineas[0],
                            id: lineas[1].replace("ID:", "").trim(),
                            descripcion: lineas
                                .slice(2, indiceCantidad)
                                .join(" "),
                            cantidad: lineas[indiceCantidad + 1],
                            valor: input ? input.value.replace(/\D/g, "") : ""
                        };
                    }

                    item = item.parentElement;
                }

                return null;

            }).filter(Boolean);

            return {
                codigo: codigo,
                productos: productos,
                organismo: organismo,
                rutOrganismo: rutOrganismo,
                region: region
            }

        }
    });

    const compra = respuestas.find(
        respuesta =>
            respuesta.result &&
            respuesta.result.codigo &&
            Array.isArray(respuesta.result.productos) &&
            respuesta.result.productos.length > 0
    );

    if (!compra) {
        codigoCompraActual = null;
        resultado.textContent = "No se pudo obtener el código o los productos.";
        return;
    }

    codigoCompraActual = compra.result.codigo;
    organismoCompraActual = compra.result.organismo;
    rutOrganismoActual = compra.result.rutOrganismo;
    regionCompraActual = compra.result.region;

    const claveBorrador =
        `borrador_${codigoCompraActual}`;

    const almacenamientoBorrador =
        await chrome.storage.local.get(
            claveBorrador
        );

    const borrador =
        almacenamientoBorrador[claveBorrador] || {};

    console.log("Código Compra Ágil:", codigoCompraActual);

    resultado.innerHTML = `
        <p><strong>Organismo:</strong> ${organismoCompraActual}</p>
        <p><strong>Región:</strong> ${regionCompraActual || "No encontrada"}</p>
    `;

    compra.result.productos.forEach((item, indice) => {

        resultado.innerHTML += `
            <div class="item">

                <strong>${item.nombre}</strong>

                <p>${item.descripcion}</p>

                <p>Cantidad: ${item.cantidad}</p>

                <label>Producto ofertado (opcional)</label>

                <input
                    type="text"
                    class="producto-ofertado"
                    data-index="${indice}"
                    value="${borrador[indice] || ""}"
                    placeholder="Ej: Frigobar Midea 93L">

                <label>Valor unitario</label>

                <input
                    type="number"
                    class="valor-unitario"
                    value="${item.valor}"
                    data-index="${indice}">

            </div>
        `;

    });

    const inputsValor = resultado.querySelectorAll(".valor-unitario");

    const inputsProducto = resultado.querySelectorAll(".producto-ofertado");

        inputsProducto.forEach(input => {

        input.addEventListener("input", async () => {

            const indice = input.dataset.index;

            borrador[indice] = input.value;

            await chrome.storage.local.set({
                [claveBorrador]: borrador
            });

        });

    });

    inputsValor.forEach(inputPopup => {

        inputPopup.addEventListener("input", async () => {

            const valor = inputPopup.value;
            const indice = Number(inputPopup.dataset.index);

            await chrome.scripting.executeScript({

                target: {
                    tabId: tab.id,
                    allFrames: true
                },

                args: [indice, valor],

                func: (indice, valor) => {

                    const labels = [...document.querySelectorAll("label")];

                    const valoresUnitarios = labels.filter(
                        label => label.innerText.trim() === "Valor unitario"
                    );

                    const label = valoresUnitarios[indice];

                    if (!label) {
                        return;
                    }

                    const bloque = label.closest(".MuiGrid-item");

                    if (!bloque) {
                        return;
                    }

                    const input = bloque.querySelector("input");

                    if (!input) {
                        return;
                    }

                    input.value = valor;

                    input.dispatchEvent(
                        new Event("input", {
                            bubbles: true
                        })
                    );

                    input.dispatchEvent(
                        new Event("change", {
                            bubbles: true
                        })
                    );

                }

            });

        });

    });

});


btnGenerarPdf.addEventListener("click", async () => {

    const items = document.querySelectorAll(".item");

    if (items.length === 0) {
        alert("Primero debes leer una compra.");
        return;
    }

    const preciosFaltantes = [...items].some(item => {

        const inputValor = item.querySelector(".valor-unitario");

        return !inputValor || Number(inputValor.value) <= 0;

    });

    if (preciosFaltantes) {
        alert("Debes completar todos los valores unitarios antes de generar el PDF.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const filas = [];
    let neto = 0;

    items.forEach(item => {

        const parrafos = item.querySelectorAll("p");

        const solicitado = parrafos[0]
            .textContent
            .trim();


        const cantidadTexto = parrafos[1]
            .textContent
            .replace("Cantidad:", "")
            .trim();

        const cantidad = parseFloat(cantidadTexto) || 1;

        const ofertado = item
            .querySelector(".producto-ofertado")
            .value
            .trim();

        const valor = Number(
            item.querySelector(".valor-unitario").value
        ) || 0;

        const subtotal = cantidad * valor;

        neto += subtotal;

        filas.push([
            solicitado,
            ofertado || "No especificado",
            cantidadTexto,
            `$${valor.toLocaleString("es-CL")}`,
            `$${subtotal.toLocaleString("es-CL")}`
        ]);

    });

    const iva = Math.round(neto * 0.19);
    const total = neto + iva;

    doc.addImage(
        logoVS,
        "PNG",
        150,   // X
        8,     // Y
        40,    // ancho
        40     // alto
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Distribuidora V&S SpA", 14, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text("RUT: 77.819.498-8", 14, 28);
    doc.text("La Capitanía 80, Oficina 108, Las Condes", 14, 34);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("COTIZACIÓN COMPRA ÁGIL", 14, 45);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    const fecha = new Date().toLocaleDateString("es-CL");
    doc.text(`Fecha: ${fecha}`, 14, 52);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("CLIENTE", 14, 62);

    doc.setDrawColor(180);
    doc.line(14, 57, 196, 57);

    doc.setFontSize(10);

    const organismoTexto = doc.splitTextToSize(
        organismoCompraActual || "No disponible",
        80
    );

    // PRIMERA FILA: ETIQUETAS
    doc.setFont("helvetica", "bold");
    doc.text("Código:", 14, 72);
    doc.text("Organismo:", 105, 72);

    // PRIMERA FILA: VALORES
    doc.setFont("helvetica", "normal");
    doc.text(codigoCompraActual || "No disponible", 14, 78);
    doc.text(organismoTexto, 105, 78);

    const altoOrganismo = organismoTexto.length * 5;
    const segundaFilaY = Math.max(94, 78 + altoOrganismo + 6);

    // SEGUNDA FILA: ETIQUETAS
    doc.setFont("helvetica", "bold");
    doc.text("RUT:", 14, segundaFilaY);
    doc.text("Región:", 105, segundaFilaY);

    // SEGUNDA FILA: VALORES
    doc.setFont("helvetica", "normal");
    doc.text(
        rutOrganismoActual || "No disponible",
        14,
        segundaFilaY + 6
    );

    const regionTexto = doc.splitTextToSize(
        regionCompraActual || "No disponible",
        80
    );

    doc.text(
        regionTexto,
        105,
        segundaFilaY + 6
    );

    const lineaFinalY =
        segundaFilaY + Math.max(12, regionTexto.length * 5 + 8);

    doc.line(14, lineaFinalY, 196, lineaFinalY);


    doc.autoTable({

        startY: lineaFinalY + 5,

        head: [[
            "Producto solicitado",
            "Producto ofertado",
            "Cantidad",
            "Valor unitario",
            "Subtotal"
        ]],

        body: filas,

        styles: {
            fontSize: 8,
            cellPadding: 3,
            valign: "middle"
        },

        headStyles: {
            fontStyle: "bold"
        },

        columnStyles: {
            0: {
                cellWidth: 48
            },
            1: {
                cellWidth: 48
            },
            2: {
                cellWidth: 22
            },
            3: {
                cellWidth: 28,
                halign: "right"
            },
            4: {
                cellWidth: 28,
                halign: "right"
            }
        }

    });

    const altoPagina = doc.internal.pageSize.getHeight();
    const margenInferior = 15;
    const espacioNecesario = 75;

    let yTotales = doc.lastAutoTable.finalY + 12;

    if (
        yTotales + espacioNecesario >
        altoPagina - margenInferior
    ) {
        doc.addPage();
        yTotales = 20;
    }

    doc.setDrawColor(180);
    doc.line(
        135,
        yTotales - 6,
        195,
        yTotales - 6
    );

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");

    doc.text(
        "Neto:",
        150,
        yTotales
    );

    doc.text(
        `$${neto.toLocaleString("es-CL")}`,
        195,
        yTotales,
        {
            align: "right"
        }
    );

    doc.text(
        "IVA 19%:",
        150,
        yTotales + 7
    );

    doc.text(
        `$${iva.toLocaleString("es-CL")}`,
        195,
        yTotales + 7,
        {
            align: "right"
        }
    );

    doc.setFont("helvetica", "bold");

    doc.text(
        "Total:",
        150,
        yTotales + 14
    );

    doc.text(
        `$${total.toLocaleString("es-CL")}`,
        195,
        yTotales + 14,
        {
            align: "right"
        }
    );

    const yObs = yTotales + 30;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);

    doc.text("Observaciones", 14, yObs);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(
        "• Oferta válida por 30 días.",
        18,
        yObs + 8
    );

    doc.text(
        "• Plazo de entrega: 1 a 3 días hábiles desde aceptada la Orden de Compra.",
        18,
        yObs + 15
    );

    //doc.save(`Cotizacion_${codigoCompraActual}.pdf`);


    const nombreArchivo =
        `Cotizacion_${codigoCompraActual}.pdf`;

    const pdfBlob =
        doc.output("blob");

    const urlPdf =
        URL.createObjectURL(pdfBlob);

    window.open(
        urlPdf,
        "_blank"
    );

    const tab = await obtenerPestanaCompraAgil();

    if (!tab?.id) {
        alert(
            "No se encontró la pestaña de Compra Ágil."
        );

        doc.save(nombreArchivo);
        return;
    }

    const pdfBase64 =
        await new Promise(resolve => {

            const lector =
                new FileReader();

            lector.onloadend = () =>
                resolve(
                    lector.result.split(",")[1]
                );

            lector.readAsDataURL(pdfBlob);

        });

    try {
        const resultados =
            await chrome.scripting.executeScript({
                target: {
                    tabId: tab.id
                },

                world: "MAIN",

                args: [
                    nombreArchivo,
                    pdfBase64
                ],

                func: (
                    nombrePdf,
                    contenidoBase64
                ) => {
                    const inputArchivo =
                        document.querySelector(
                            'input[type="file"]'
                        );

                    if (!inputArchivo) {
                        throw new Error(
                            "No se encontró el selector de archivos."
                        );
                    }

                    const binario =
                        atob(contenidoBase64);

                    const bytes =
                        new Uint8Array(
                            binario.length
                        );

                    for (
                        let indice = 0;
                        indice < binario.length;
                        indice++
                    ) {
                        bytes[indice] =
                            binario.charCodeAt(indice);
                    }

                    const archivo = new File(
                        [bytes],
                        nombrePdf,
                        {
                            type: "application/pdf"
                        }
                    );

                    const transferencia =
                        new DataTransfer();

                    transferencia.items.add(
                        archivo
                    );

                    inputArchivo.files =
                        transferencia.files;

                    inputArchivo.dispatchEvent(
                        new Event(
                            "change",
                            {
                                bubbles: true
                            }
                        )
                    );

                    return {
                        ejecutado: true,
                        nombreArchivo:
                            archivo.name
                    };
                }
            });

        const resultadoSubida =
            resultados[0]?.result;

        if (!resultadoSubida?.ejecutado) {
            throw new Error(
                "El portal no recibió el archivo."
            );
        }

        console.log(
            "[V&S] PDF enviado al selector oficial:",
            resultadoSubida
        );

    } catch (error) {
        console.error(
            "[V&S] Error al enviar el PDF:",
            error
        );

        alert(
            "No se pudo cargar automáticamente el PDF. " +
            "Se descargará como respaldo.\n\n" +
            error.message
        );

        doc.save(nombreArchivo);
    }
});

let codigoCompraDetectada = null;


async function cargarUltimaCompraDetectada() {

    const almacenamiento =
        await chrome.storage.local.get(
            "ultimaCompraDetectada"
        );

    const compra =
        almacenamiento.ultimaCompraDetectada;

    if (
        !compra?.codigo ||
        compra.codigo === codigoCompraDetectada
    ) {
        return;
    }

    codigoCompraDetectada = compra.codigo;

    console.log(
        "[V&S SidePanel] Cargando automáticamente:",
        compra.codigo
    );

    botonLeerCompra.click();
}


chrome.storage.onChanged.addListener(
    (changes, areaName) => {

        if (
            areaName !== "local" ||
            !changes.ultimaCompraDetectada
        ) {
            return;
        }

        const compraNueva =
            changes.ultimaCompraDetectada.newValue;

        if (!compraNueva?.codigo) {
            return;
        }

        codigoCompraDetectada =
            compraNueva.codigo;

        console.log(
            "[V&S SidePanel] Nueva compra detectada:",
            compraNueva.codigo
        );

        botonLeerCompra.click();
    }
);


cargarUltimaCompraDetectada();
