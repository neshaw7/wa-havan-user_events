import mongoose, { Document, Schema } from 'mongoose';

// Interface para o documento
export interface IDocument extends Document {
  documentId: string;
  data: any;
  createdAt: Date;
  updatedAt: Date;
}

// Schema do documento
const documentSchema: Schema = new Schema({
  documentId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  data: {
    type: Schema.Types.Mixed,
    required: true
  }
}, {
  timestamps: true,
  collection: process.env.COLLECTION_NAME || 'documents'
});

export const DocumentModel = mongoose.model<IDocument>('Document', documentSchema);
