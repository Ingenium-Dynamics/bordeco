// catalog.js - compatible con Firebase 9 compat

document.addEventListener("DOMContentLoaded", loadProducts);

async function loadProducts() {
    const container = document.getElementById("products-container");
    container.innerHTML = `
        <div class="col-12 text-center">
            <div class="spinner-border text-primary" role="status"></div>
        </div>`;

    try {
        // Obtener vehículos desde Firestore
        const snap = await db.collection("productos").get();

        if (snap.empty) {
            container.innerHTML = `
                <div class="col-12 text-center">
                    <p>No hay vehículos registrados.</p>
                </div>`;
            return;
        }

        let html = "";

        snap.forEach(doc => {
            const data = doc.data();

            // Manejo seguro de fotos
            const fotos = Array.isArray(data.fotos) && data.fotos.length > 0 
                ? data.fotos
                : ["https://via.placeholder.com/600x400?text=Sin+foto"];

            const carouselId = `carrusel-${doc.id}`;

            html += `
                <div class="col-md-4 mb-4">
                    <div class="card h-100">

                        <div id="${carouselId}" class="carousel slide" data-bs-ride="carousel">
                            <div class="carousel-inner">
                                ${fotos.map((url, i) => `
                                    <div class="carousel-item ${i === 0 ? "active" : ""}">
                                        <img src="${url}" class="d-block w-100" style="height:230px;object-fit:cover;">
                                    </div>
                                `).join("")}
                            </div>

                            ${fotos.length > 1 ? `
                            <button class="carousel-control-prev" type="button" data-bs-target="#${carouselId}" data-bs-slide="prev">
                                <span class="carousel-control-prev-icon"></span>
                            </button>
                            <button class="carousel-control-next" type="button" data-bs-target="#${carouselId}" data-bs-slide="next">
                                <span class="carousel-control-next-icon"></span>
                            </button>
                            ` : ""}
                        </div>

                        <div class="card-body d-flex flex-column">
                            <h5>${data.nombre || "Sin nombre"}</h5>
                            <p>${data.descripcion || ""}</p>
                            <p><strong>Precio:</strong> ${data.precio ? data.precio.toLocaleString() : "Consultar"}</p>
                            <p><strong>Año:</strong> ${data.anio || ""} | <strong>KM:</strong> ${data.kilometraje || ""}</p>

                            <a class="btn btn-primary mt-auto" href="detalle.html?id=${doc.id}">
                                Ver detalles
                            </a>
                        </div>

                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

    } catch (error) {
        console.error("Error cargando vehículos:", error);
        container.innerHTML = `
            <div class="col-12 text-center">
                <p>Error cargando datos.</p>
            </div>`;
    }
}
