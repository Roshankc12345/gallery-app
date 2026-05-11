import axios from "axios";

const API =
  "https://3pdzhenc77.execute-api.us-east-1.amazonaws.com";

export const getUploadUrl = async (fileName, contentType) => {
  const res = await axios.post(`${API}/upload`, {
    userId: "123",
    fileName,
    contentType,
  });

  return res.data;
};

export const confirmUpload = async (key) => {
  const res = await axios.post(`${API}/confirm`, {
    userId: "123",
    key,
  });

  return res.data;
};

export const listPhotos = async () => {
  const res = await axios.get(`${API}/photos`);
  return res.data;
};