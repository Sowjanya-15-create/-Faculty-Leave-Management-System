import os
import uuid
from werkzeug.utils import secure_filename
from flask import current_app

class StorageService:
    """
    Cloud-provider independent storage service.
    Supports Local Disk, AWS S3, Azure Blob, and Google Cloud Storage.
    """

    @staticmethod
    def is_allowed_file(filename):
        if not filename or '.' not in filename:
            return False
        ext = filename.rsplit('.', 1)[1].lower()
        allowed = current_app.config.get('ALLOWED_EXTENSIONS', {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'})
        return ext in allowed

    @classmethod
    def save_file(cls, file):
        """
        Saves uploaded file securely either locally or to the configured cloud provider.
        Returns a tuple: (stored_path_or_url, original_filename)
        """
        if not file or file.filename == '':
            return None, None

        if not cls.is_allowed_file(file.filename):
            raise ValueError("Unsupported file format. Allowed types: PDF, PNG, JPG, JPEG, DOC, DOCX")

        original_filename = secure_filename(file.filename)
        ext = original_filename.rsplit('.', 1)[1].lower()
        unique_filename = f"{uuid.uuid4().hex[:12]}_{original_filename}"

        provider = current_app.config.get('STORAGE_PROVIDER', 'local').lower()

        # 1. AWS S3 Provider
        if provider == 'aws_s3':
            bucket_name = current_app.config.get('AWS_S3_BUCKET')
            try:
                import boto3
                s3_client = boto3.client('s3')
                s3_key = f"faculty_documents/{unique_filename}"
                s3_client.upload_fileobj(file, bucket_name, s3_key)
                s3_url = f"https://{bucket_name}.s3.amazonaws.com/{s3_key}"
                return s3_url, original_filename
            except Exception as e:
                current_app.logger.warning(f"S3 upload failed ({e}), falling back to local storage.")

        # 2. Azure Blob Storage Provider
        elif provider == 'azure_blob':
            container_name = current_app.config.get('AZURE_STORAGE_CONTAINER')
            try:
                from azure.storage.blob import BlobServiceClient
                connect_str = os.getenv('AZURE_STORAGE_CONNECTION_STRING')
                blob_service_client = BlobServiceClient.from_connection_string(connect_str)
                blob_client = blob_service_client.get_blob_client(container=container_name, blob=unique_filename)
                blob_client.upload_blob(file)
                return blob_client.url, original_filename
            except Exception as e:
                current_app.logger.warning(f"Azure Blob upload failed ({e}), falling back to local storage.")

        # 3. Google Cloud Storage Provider
        elif provider == 'gcp_storage':
            bucket_name = current_app.config.get('GCP_STORAGE_BUCKET')
            try:
                from google.cloud import storage
                storage_client = storage.Client()
                bucket = storage_client.bucket(bucket_name)
                blob = bucket.blob(f"faculty_documents/{unique_filename}")
                blob.upload_from_file(file)
                return blob.public_url, original_filename
            except Exception as e:
                current_app.logger.warning(f"GCP Storage upload failed ({e}), falling back to local storage.")

        # Default Local Storage
        upload_folder = current_app.config.get('UPLOAD_FOLDER')
        os.makedirs(upload_folder, exist_ok=True)
        local_path = os.path.join(upload_folder, unique_filename)
        file.seek(0)
        file.save(local_path)
        
        # Relative file identifier for easy serving
        return unique_filename, original_filename
