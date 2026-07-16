import mongoose, { Schema, Document } from 'mongoose';

export interface ICounter extends Document {
  schoolId: mongoose.Types.ObjectId;
  prefix: string;
  seq: number;
}

const CounterSchema = new Schema<ICounter>({
  schoolId: {
    type: Schema.Types.ObjectId,
    ref: 'School',
    required: true,
  },
  prefix: {
    type: String,
    required: true,
  },
  seq: {
    type: Number,
    required: true,
    default: 0,
  },
});

CounterSchema.index({ schoolId: 1, prefix: 1 }, { unique: true });

export default mongoose.models.Counter || mongoose.model<ICounter>('Counter', CounterSchema);
