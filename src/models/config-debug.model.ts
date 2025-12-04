import mongoose, { Document, Schema } from 'mongoose';

// Interface para o documento de configuração
export interface IConfigDebug extends Document {
  _id: string;
  value: string;
  description?: string;
  url?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Schema do documento de configuração debug
const configDebugSchema: Schema = new Schema({
  _id: {
    type: String,
    required: true
  },
  value: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: false
  },
  url: {
    type: String,
    required: false
  }
}, {
  timestamps: true,
  collection: 'config-debug'
});

export const ConfigDebugModel = mongoose.model<IConfigDebug>('ConfigDebug', configDebugSchema);
