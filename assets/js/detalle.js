document.addEventListener("DOMContentLoaded", loadVehicleDetail);

function getQueryParam(name) {
    const url = new URL(window.location.href);
    return url.searchParams.get(name);
}

async function loadVehicleDetail() {
    const id = getQueryParam("id");

    if (!id) {
        document.getElementById("vehicle-container").innerHTML =
            "<h3>Error: No se especificó el vehículo.</h3>";
        return;
    }

    try {
        const docSnap = await db.collection("productos").doc(id).get();

        if (!docSnap.exists) {
            document.getElementById("vehicle-container").innerHTML =
                "<h3>Vehículo no encontrado.</h3>";
            return;
        }

        renderVehicle(docSnap.data(), id);

    } catch (error) {
        console.error(error);
        document.getElementById("vehicle-container").innerHTML =
            "<h3>Error al cargar los datos.</h3>";
    }
}

function renderVehicle(p, id) {

    const container = document.getElementById("vehicle-container");

    const fotos = p.fotos && p.fotos.length > 0
        ? p.fotos
        : ["https://via.placeholder.com/800x500?text=Sin+Imagen"];


    // 🟦 Carrusel
    const carousel = `
        <div id="car-detail-${id}" class="carousel slide mb-4" data-bs-ride="carousel">
            <div class="carousel-inner">
                ${fotos.map((url, index) => `
                    <div class="carousel-item ${index === 0 ? 'active' : ''}">
                        <img src="${url}" class="d-block w-100 car-image">
                    </div>
                `).join("")}
            </div>

            <button class="carousel-control-prev" type="button"
                data-bs-target="#car-detail-${id}" data-bs-slide="prev">
                <span class="carousel-control-prev-icon"></span>
            </button>

            <button class="carousel-control-next" type="button"
                data-bs-target="#car-detail-${id}" data-bs-slide="next">
                <span class="carousel-control-next-icon"></span>
            </button>
        </div>
    `;


    // 🟩 Detalles
    container.innerHTML = `
        <div class="row">

            <div class="col-md-8">
                ${carousel}
            </div>

            <div class="col-md-4">

                <h2>${p.nombre}</h2>
                <p>${p.descripcion}</p>

                <ul class="list-group mb-3">
                    <li class="list-group-item"><b>Condición:</b> ${p.cond_vehiculo}</li>
                    <li class="list-group-item"><b>Estado:</b> ${p.estado_registro}</li>
                    <li class="list-group-item"><b>Precio:</b> $${p.precio.toLocaleString()}</li>
                    <li class="list-group-item"><b>Año:</b> ${p.anio}</li>
                    <li class="list-group-item"><b>Kilometraje:</b> ${p.kilometraje} km</li>
                    <li class="list-group-item"><b>Transmisión:</b> ${p.transmision}</li>
                    <li class="list-group-item"><b>Combustible:</b> ${p.combustible}</li>
                </ul>

                <a href="index.html" class="btn btn-secondary w-100">Volver al catálogo</a>
            </div>
        </div>
    `;
}

