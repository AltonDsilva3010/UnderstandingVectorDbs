const uploadBtn = document.getElementById("uploadBtn");
const searchBtn = document.getElementById("searchBtn");
const imageInput = document.getElementById("imageInput");
const resultsDiv = document.getElementById("results");
const statusText = document.getElementById("status");

const API_URL = "http://localhost:3000";

const previewImage = document.getElementById("previewImage");

imageInput.addEventListener("change", () => {
  const file = imageInput.files[0];

  if (!file) return;

  const imageURL = URL.createObjectURL(file);

  previewImage.src = imageURL;
});

function getSelectedFile() {
  const file = imageInput.files[0];
  if (!file) {
    alert("Please select an image first");
    return null;
  }
  return file;
}

uploadBtn.onclick = async () => {
  const file = getSelectedFile();
  if (!file) return;

  const formData = new FormData();
  formData.append("image", file);

  statusText.innerText = "Uploading...";

  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  statusText.innerText = "Upload complete";
  console.log(data);
};

searchBtn.onclick = async () => {
  const file = getSelectedFile();
  if (!file) return;

  const formData = new FormData();
  formData.append("image", file);

  statusText.innerText = "Searching...";

  const res = await fetch(`${API_URL}/search`, {
    method: "POST",
    body: formData,
  });

  const data = await res.json();

  statusText.innerText = "Results found";

  displayResults(data);
};

/* Display results */

function displayResults(images) {
  resultsDiv.innerHTML = "";

  images.forEach((img) => {
    const imageElement = document.createElement("img");
    imageElement.src = img.path;

    resultsDiv.appendChild(imageElement);
  });
}
