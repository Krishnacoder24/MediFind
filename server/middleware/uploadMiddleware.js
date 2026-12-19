import multer from "multer";

// Store uploaded file in memory (req.file.buffer) inntead of saving to disk
const storage = multer.memoryStorage();

// Only accept common image formats
const fileFilter = (req,file,cb) =>{
  const allowedTypes = ["image/jpeg","image/jpg","image/png","image/webp"];
  if(allowedTypes.includes(file.mimetype)){
    cb(null,true);
  }
  else{
    cb(new Error("Only JPEG,PNG and WebP Images are allowed"),false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits:{fileSize:5 * 1024 * 1024} // 5 MB
});

export default upload;



const csvFileFilter = (req,file,cb)=>{
  const isCsvMime = file.mimetype === "text/csv" || 
                    file.mimetype === "application/vnd.ms-excel";
  const isCsvExt = file.originalname.toLowerCase().endsWith(".csv");

  if(isCsvMime || isCsvExt){
    cb(null,true);
  }
  else{
    cb(new Error("Only CSV files are allowed"),false);
  }
};

export const uploadCSV = multer({
  storage,
  fileFilter:csvFileFilter,
  limits:{fileSize:5 * 1024* 1024} // 5 MB Max
});


