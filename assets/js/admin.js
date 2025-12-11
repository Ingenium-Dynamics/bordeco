/********************************************************************
 *  ADMIN.JS – AUTOMOTORA  
 *  Soporta:
 *   ✔ Login + Logout Firebase  
 *   ✔ Crear vehículo  
 *   ✔ Editar vehículo  
 *   ✔ Editar fotos (ver, borrar, agregar nuevas)  
 *   ✔ Cambiar estado (vendido / disponible)  
 *   ✔ Tabla de listados con primera foto  
 ********************************************************************/

// =============================
// CONFIG
// =============================
//const IMGBB_API_KEY = "TU_API_KEY_IMGBB"; // <-- REEMPLAZA ESTO

let uploadedPhotosTemp = [];        // Fotos nuevas (subidas ahora)
let existingPhotos = [];            // Fotos que ya tenía el producto
let editingId = null;               // ID del producto en edición


// =============================
// LOGIN / LOGOUT
// =============================
window.login = async function () {
    const email = document.getElementById("email").value.trim();
    const pass = document.getElementById("password").value.trim();
    try {
        await firebase.auth().signInWithEmailAndPassword(email, pass);
    } catch (e) {
        alert("Error en login: " + e.message);
    }
};

window.logout = async function () {
    firebase.auth().signOut();
};


// =============================
// AUTH STATE
// =============================
firebase.auth().onAuthStateChanged((user) => {
    const login = document.getElementById("login-section");
    const admin = document.getElementById("admin-section");

    if (user) {
        login.classList.add("d-none");
        admin.classList.remove("d-none");
        loadAdminList();
    } else {
        login.classList.remove("d-none");
        admin.classList.add("d-none");
    }
});


// =============================
// SUBIR FOTO A IMGBB
// =============================
async function uploadToImgBB(file) {
    const fm = new FormData();
    fm.append("image", file);

    const resp = await fetch(
        `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`,
        { method: "POST", body: fm }
    );

    const json = await resp.json();

    if (!json?.data?.url) {
        throw new Error("Error subiendo imagen a imgbb");
    }

    return json.data.url;
}


// =============================
// AGREGAR CAMPO DE FOTO
// =============================
function addPhotoField() {
    const container = document.getElementById("images-container");

    const wrapper = document.createElement("div");
    wrapper.className = "mb-3 border p-2 rounded";

    wrapper.innerHTML = `
        <input type="file" class="form-control mb-2 img-input" accept="image/*">
        <img class="preview" style="display:none;width:140px;height:100px;object-fit:cover;border:1px solid #ddd;border-radius:6px;">
        <button class="btn btn-danger btn-sm mt-2 remove-field">Eliminar</button>
    `;

    // botón eliminar campo
    wrapper.querySelector(".remove-field").onclick = () => wrapper.remove();

    // cuando cambia la foto
    wrapper.querySelector(".img-input").onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const preview = wrapper.querySelector(".preview");
        preview.src = URL.createObjectURL(file);
        preview.style.display = "block";

        // subir a imgbb
        const url = await uploadToImgBB(file);

        uploadedPhotosTemp.push(url);
        renderPhotoPreview();
    };

    container.appendChild(wrapper);
}

window.addPhotoField = addPhotoField; // por si HTML lo llama


// =============================
// RENDERIZAR PREVIEW
// =============================
function renderPhotoPreview() {
    const preview = document.getElementById("previewContainer");
    preview.innerHTML = "";

    // Fotos antiguas (modo editar)
    existingPhotos.forEach((url, i) => {
        const div = document.createElement("div");
        div.className = "d-inline-block me-2 text-center";
        div.innerHTML = `
            <img src="${url}" style="width:120px;height:90px;object-fit:cover;border:1px solid #ccc;border-radius:6px;">
            <br>
            <button class="btn btn-sm btn-outline-danger mt-1" onclick="removeExistingPhoto(${i})">Eliminar</button>
        `;
        preview.appendChild(div);
    });

    // Fotos nuevas
    uploadedPhotosTemp.forEach((url, i) => {
        const div = document.createElement("div");
        div.className = "d-inline-block me-2 text-center";
        div.innerHTML = `
            <img src="${url}" style="width:120px;height:90px;object-fit:cover;border:1px solid #ccc;border-radius:6px;">
            <br>
            <button class="btn btn-sm btn-outline-danger mt-1" onclick="removeNewPhoto(${i})">Eliminar</button>
        `;
        preview.appendChild(div);
    });
}

window.removeExistingPhoto = function (i) {
    existingPhotos.splice(i, 1);
    renderPhotoPreview();
};

window.removeNewPhoto = function (i) {
    uploadedPhotosTemp.splice(i, 1);
    renderPhotoPreview();
};


// =============================
// GUARDAR PRODUCTO
// =============================
document.getElementById("form-producto").onsubmit = async (e) => {
    e.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const descripcion = document.getElementById("descripcion").value.trim();
    const precio = Number(document.getElementById("precio").value);
    const anio = document.getElementById("anio").value.trim();
    const km = Number(document.getElementById("kilometraje").value);
    const estado = (document.getElementById("estado").value);
    const transmision = (document.getElementById("transmision").value);
    const combustible = (document.getElementById("combustible").value);
    const fotosFinales = [...existingPhotos, ...uploadedPhotosTemp];

    const data = {
        nombre,
        descripcion,
        precio,
        anio,
        kilometraje: km,
        fotos: fotosFinales,
        estado:estado,
        transmision:transmision,
        combustible:combustible,
        estado_registro: "disponible",
        creado_en: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        if (editingId) {
            await db.collection("productos").doc(editingId).update(data);
            alert("Vehículo actualizado");
        } else {
            await db.collection("productos").add(data);
            alert("Vehículo registrado");
        }
    } catch (e) {
        alert("Error guardando producto: " + e.message);
        return;
    }

    // limpiar estados
    editingId = null;
    existingPhotos = [];
    uploadedPhotosTemp = [];

    // cerrar modal
    afterSaveSuccess();
};


// =============================
// CERRAR MODAL + RECARGAR LISTA
// =============================
function afterSaveSuccess() {
    const modalEl = document.getElementById("productoModal");
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();

    document.getElementById("form-producto").reset();
    document.getElementById("images-container").innerHTML = "";
    document.getElementById("previewContainer").innerHTML = "";

    loadAdminList();
}


// =============================
// LISTA DEL ADMIN (TABLA)
// =============================
async function loadAdminList() {
    const tbody = document.getElementById("admin-list");
    tbody.innerHTML = `<tr><td colspan="6" class="text-center">Cargando...</td></tr>`;

    const snap = await db.collection("productos")
        .orderBy("estado_registro", "desc")
        .get();

    let html = "";

    snap.forEach((doc) => {
        const d = doc.data();

        const foto = d.fotos && d.fotos.length
            ? d.fotos[0]
            : "https://via.placeholder.com/140x100?text=Sin+Foto";

        html += `
            <tr>
                <td><img src="${foto}" style="width:120px;height:90px;object-fit:cover;border-radius:6px;"></td>
                <td>${d.nombre}</td>
                <td>${d.anio}</td>
                <td>$ ${d.precio.toLocaleString()}</td>

                <!-- MOSTRAR SOLO EL CAMPO ESTADO -->
                <td>
                    <span class="badge ${d.estado === "nuevo" ? "bg-primary" : "bg-secondary"}">
                        ${d.estado}
                    </span>
                </td>

                <td>
                    <button class="btn btn-warning btn-sm me-1 btn-edit" data-id="${doc.id}">Editar</button>

                    <button class="btn btn-danger btn-sm btn-sell" data-id="${doc.id}">
                        ${d.estado_registro === "vendido" ? "Reactivar" : "Vender"}
                    </button>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;

    // ================================
    // CONECTAR LOS EVENTOS CORRECTAMENTE
    // ================================
    document.querySelectorAll(".btn-edit").forEach(btn => {
        btn.addEventListener("click", () => {
            window.editarItem(btn.dataset.id);
        });
    });

    document.querySelectorAll(".btn-sell").forEach(btn => {
        btn.addEventListener("click", () => {
            window.marcarVendido(btn.dataset.id);
        });
    });
}



// =============================
// MARCAR COMO VENDIDO / DISPONIBLE
// =============================
async function marcarVendido(id) {
    const ref = db.collection("productos").doc(id);
    const snap = await ref.get();
    const est = snap.data().estado_registro;

    await ref.update({ estado_registro: est === "vendido" ? "disponible" : "vendido" });
    loadAdminList();
}

window.marcarVendido = marcarVendido;


// =============================
// EDITAR VEHÍCULO
// =============================
async function editarItem(id) {
    editingId = id;

    const snap = await db.collection("productos").doc(id).get();
    const d = snap.data();

    // completar campos
    document.getElementById("nombre").value = d.nombre;
    document.getElementById("descripcion").value = d.descripcion;
    document.getElementById("precio").value = d.precio;
    document.getElementById("anio").value = d.anio;
    document.getElementById("kilometraje").value = d.kilometraje;
    document.getElementById("estado").value = d.estado;
    document.getElementById("transmision").value = d.transmision;
    document.getElementById("combustible").value = d.combustible;

    existingPhotos = d.fotos || [];
    uploadedPhotosTemp = [];

    renderPhotoPreview();

    // abrir modal
    const modal = new bootstrap.Modal(document.getElementById("productoModal"));
    modal.show();
}

window.editarItem = editarItem;
