import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "react-oidc-context";

// TODO: Replace with your actual deployed API Gateway URL and CloudFront domain
const API = import.meta.env.VITE_API_URL;
const CLOUDFRONT_DOMAIN = import.meta.env.VITE_CLOUDFRONT_DOMAIN;

function App() {
  const auth = useAuth();
  const [file, setFile] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const loadPhotos = async () => {
    if (!auth.isAuthenticated || !auth.user) return;
    
    try {
      const token = auth.user.id_token; // Use ID token or Access token depending on API Gateway Authorizer
      const userId = auth.user.profile.sub; // Cognito User ID

      const res = await axios.get(`${API}/api/listPhotos`, {
        params: { userId },
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setPhotos(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (auth.isAuthenticated) {
      loadPhotos();
    }
  }, [auth.isAuthenticated]);

  const uploadPhoto = async () => {
    if (!file) {
      setMessage("Please choose a file");
      return;
    }
    if (!auth.isAuthenticated || !auth.user) {
      setMessage("Please log in first");
      return;
    }

    try {
      setLoading(true);
      const token = auth.user.id_token;
      const userId = auth.user.profile.sub;
      const contentType = file.type;

      // 1. Get presigned upload URL
      const uploadRes = await axios.post(`${API}/api/getUploadUrl`, {
        userId,
        fileName: file.name,
        contentType,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // 2. Upload file directly to S3 via presigned URL
      await axios.put(uploadRes.data.url, file, {
        headers: {
          "Content-Type": contentType,
        },
      });

      // 3. Confirm upload and save metadata to DynamoDB
      await axios.post(`${API}/api/confirmUpload`, {
        userId,
        key: uploadRes.data.key,
        size: file.size,
        caption: file.name
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setMessage("Upload successful! 🎉");
      setFile(null);
      // Wait a few seconds for thumbnailer to run before reloading photos
      setTimeout(() => loadPhotos(), 2000);

    } catch (err) {
      console.error(err);
      setMessage("Upload failed ❌");
    } finally {
      setLoading(false);
    }
  };

  const deletePhoto = async (photoId) => {
    if (!window.confirm("Are you sure you want to delete this photo?")) return;
    
    try {
      const token = auth.user.id_token;
      const userId = auth.user.profile.sub;

      await axios.delete(`${API}/api/deletePhoto`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { userId, photoId }
      });

      // Remove from state immediately
      setPhotos(photos.filter(p => p.photoId !== photoId));
      setMessage("Photo deleted! 🗑️");
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error(err);
      setMessage("Failed to delete photo ❌");
    }
  };

  const downloadPhoto = async (url, filename) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error("Error downloading photo:", error);
      alert("Failed to download photo. It might be blocked by browser policies.");
    }
  };

  if (auth.isLoading) {
    return <div style={{ color: "white", textAlign: "center", padding: "50px" }}>Loading Auth...</div>;
  }

  if (auth.error) {
    return <div style={{ color: "white", textAlign: "center", padding: "50px" }}>Auth error: {auth.error.message}</div>;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to right, #141e30, #243b55)",
        padding: "40px",
        fontFamily: "Arial"
      }}
    >
      <div style={{ maxWidth: "1200px", margin: "auto" }}>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "40px" }}>
          <h1 style={{ color: "white", fontSize: "32px", margin: 0 }}>
            ☁ Cloud Photo Gallery
          </h1>
          <div>
            {!auth.isAuthenticated ? (
              <button
                onClick={() => auth.signinRedirect()}
                style={{
                  background: "#10b981", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold"
                }}
              >
                Log In
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <span style={{ color: "white" }}>Hello, {auth.user?.profile.email}</span>
                <button
                  onClick={() => auth.removeUser()}
                  style={{
                    background: "#ef4444", color: "white", border: "none", padding: "10px 20px", borderRadius: "8px", cursor: "pointer", fontWeight: "bold"
                  }}
                >
                  Log Out
                </button>
              </div>
            )}
          </div>
        </div>

        {auth.isAuthenticated ? (
          <>
            <div
              style={{
                background: "white", padding: "30px", borderRadius: "20px", textAlign: "center", marginBottom: "40px", boxShadow: "0 8px 25px rgba(0,0,0,0.3)"
              }}
            >
              <input
                type="file"
                onChange={(e) => setFile(e.target.files[0])}
                style={{ marginBottom: "20px" }}
              />
              <br />
              <button
                onClick={uploadPhoto}
                disabled={loading}
                style={{
                  background: "#2563eb", color: "white", border: "none", padding: "14px 28px", borderRadius: "10px", fontSize: "16px", cursor: "pointer", fontWeight: "bold"
                }}
              >
                {loading ? "Uploading..." : "Upload Photo"}
              </button>
              <p style={{ marginTop: "20px", color: message.includes("successful") ? "green" : "red", fontWeight: "bold" }}>
                {message}
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "25px" }}>
              {photos.map((photo, index) => {
                const thumbnailUrl = `${CLOUDFRONT_DOMAIN}/${photo.photoId}`;
                return (
                  <div key={index} style={{ background: "white", borderRadius: "18px", overflow: "hidden", boxShadow: "0 8px 20px rgba(0,0,0,0.3)", transition: "0.3s" }}>
                    <a href={thumbnailUrl} target="_blank" rel="noopener noreferrer">
                      <img
                        src={thumbnailUrl}
                        alt={photo.caption}
                        style={{ width: "100%", height: "250px", objectFit: "cover" }}
                        onError={(e) => { e.target.src = "https://via.placeholder.com/250?text=Processing..."; }}
                      />
                    </a>
                    <div style={{ padding: "15px" }}>
                      <p style={{ fontSize: "14px", color: "#555", wordBreak: "break-all", margin: "0 0 10px 0" }}>
                        <strong>File:</strong> <a href={thumbnailUrl} target="_blank" rel="noopener noreferrer" style={{color: "#2563eb", textDecoration: "none"}}>{photo.caption}</a>
                      </p>
                      <p style={{ fontSize: "12px", color: "#888", margin: "0 0 15px 0" }}>
                        Size: {(photo.size / 1024).toFixed(1)} KB <br/>
                        Uploaded: {new Date(Number(photo.uploadedAt)).toLocaleString()}
                      </p>
                      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(thumbnailUrl);
                            alert("URL copied to clipboard!");
                          }}
                          style={{
                            background: "#4b5563", color: "white", border: "none", padding: "6px 12px", borderRadius: "5px", cursor: "pointer", fontSize: "12px", flex: 1
                          }}
                        >
                          📋 Copy URL
                        </button>
                        <button 
                          onClick={() => downloadPhoto(thumbnailUrl, photo.caption)}
                          style={{
                            background: "#10b981", color: "white", border: "none", padding: "6px 12px", borderRadius: "5px", cursor: "pointer", fontSize: "12px", flex: 1
                          }}
                        >
                          ⬇️ Download
                        </button>
                        <button 
                          onClick={() => deletePhoto(photo.photoId)}
                          style={{
                            background: "#ef4444", color: "white", border: "none", padding: "6px 12px", borderRadius: "5px", cursor: "pointer", fontSize: "12px", flex: 1
                          }}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", color: "#d1d5db", marginTop: "100px", fontSize: "20px" }}>
            Please log in to view and upload photos.
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
