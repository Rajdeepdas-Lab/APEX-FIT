import React, { useEffect, useId, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  getExercisesForMuscle,
  getGuideMuscleMapping,
  GUIDE_MUSCLE_LABELS,
  GuideMuscleId,
} from '../data/muscleMap';
import { MUSCLE_INFO } from '../data/muscleInfo';

interface MuscleMapProps {
  exerciseId?: string;
  compact?: boolean;
  /** Hide muscle pill legend below the SVG (e.g., when rendered above in Focus Area) */
  hideLabels?: boolean;
  /** Render without the outer card border/background for seamless embedding inside sheets */
  bare?: boolean;
  /** Optional controlled selected muscle state */
  selectedMuscle?: GuideMuscleId | null;
  onSelectMuscle?: (muscle: GuideMuscleId | null) => void;
  /** Jump directly to another exercise from the Muscle Info Card */
  onSelectExercise?: (exerciseId: string) => void;
  /** Disable tap/keyboard interactivity and info cards for mini Focus Area preview */
  readOnly?: boolean;
}

interface MusclePathDef {
  d: string;
  muscle: GuideMuscleId | '_base';
}

// Exact smooth cubic-Bezier anatomical geometry (viewBox 0 0 600 440)
const ANATOMY_PATHS: MusclePathDef[] = [
  // Front figure
  { d: 'M 155.0 21.0 C 159.3 21.0, 164.8 22.0, 168.0 25.0 C 171.2 28.0, 173.5 33.8, 174.0 39.0 C 174.5 44.2, 172.8 51.2, 171.0 56.0 C 169.2 60.8, 165.7 65.3, 163.0 68.0 C 160.3 70.7, 157.7 72.0, 155.0 72.0 C 152.3 72.0, 149.7 70.7, 147.0 68.0 C 144.3 65.3, 140.8 60.8, 139.0 56.0 C 137.2 51.2, 135.5 44.2, 136.0 39.0 C 136.5 33.8, 138.8 28.0, 142.0 25.0 C 145.2 22.0, 150.7 21.0, 155.0 21.0 Z', muscle: '_base' },
  { d: 'M 146.0 68.0 C 149.5 65.0, 160.5 65.0, 164.0 68.0 C 167.5 71.0, 170.5 83.0, 167.0 86.0 C 163.5 89.0, 146.5 89.0, 143.0 86.0 C 139.5 83.0, 142.5 71.0, 146.0 68.0 Z', muscle: '_base' },
  { d: 'M 144.0 79.0 C 142.0 78.5, 138.0 83.7, 134.0 86.0 C 130.0 88.3, 120.3 91.2, 120.0 93.0 C 119.7 94.8, 127.7 97.7, 132.0 97.0 C 136.3 96.3, 144.0 92.0, 146.0 89.0 C 148.0 86.0, 146.0 79.5, 144.0 79.0 Z', muscle: 'traps' },
  { d: 'M 166.0 79.0 C 168.0 78.5, 172.0 83.7, 176.0 86.0 C 180.0 88.3, 189.7 91.2, 190.0 93.0 C 190.3 94.8, 182.3 97.7, 178.0 97.0 C 173.7 96.3, 166.0 92.0, 164.0 89.0 C 162.0 86.0, 164.0 79.5, 166.0 79.0 Z', muscle: 'traps' },
  { d: 'M 120.0 94.0 C 117.7 92.5, 111.7 96.2, 108.0 99.0 C 104.3 101.8, 100.2 106.7, 98.0 111.0 C 95.8 115.3, 94.0 121.5, 95.0 125.0 C 96.0 128.5, 100.8 132.2, 104.0 132.0 C 107.2 131.8, 111.0 128.0, 114.0 124.0 C 117.0 120.0, 121.0 113.0, 122.0 108.0 C 123.0 103.0, 122.3 95.5, 120.0 94.0 Z', muscle: 'shoulders' },
  { d: 'M 190.0 94.0 C 192.3 92.5, 198.3 96.2, 202.0 99.0 C 205.7 101.8, 209.8 106.7, 212.0 111.0 C 214.2 115.3, 216.0 121.5, 215.0 125.0 C 214.0 128.5, 209.2 132.2, 206.0 132.0 C 202.8 131.8, 199.0 128.0, 196.0 124.0 C 193.0 120.0, 189.0 113.0, 188.0 108.0 C 187.0 103.0, 187.7 95.5, 190.0 94.0 Z', muscle: 'shoulders' },
  { d: 'M 124.0 98.0 C 127.7 94.2, 136.2 95.7, 141.0 96.0 C 145.8 96.3, 151.0 95.0, 153.0 100.0 C 155.0 105.0, 154.8 120.3, 153.0 126.0 C 151.2 131.7, 146.7 133.2, 142.0 134.0 C 137.3 134.8, 128.8 133.5, 125.0 131.0 C 121.2 128.5, 119.2 124.5, 119.0 119.0 C 118.8 113.5, 120.3 101.8, 124.0 98.0 Z', muscle: 'chest' },
  { d: 'M 186.0 98.0 C 182.3 94.2, 173.8 95.7, 169.0 96.0 C 164.2 96.3, 159.0 95.0, 157.0 100.0 C 155.0 105.0, 155.2 120.3, 157.0 126.0 C 158.8 131.7, 163.3 133.2, 168.0 134.0 C 172.7 134.8, 181.2 133.5, 185.0 131.0 C 188.8 128.5, 190.8 124.5, 191.0 119.0 C 191.2 113.5, 189.7 101.8, 186.0 98.0 Z', muscle: 'chest' },
  { d: 'M 95.0 124.0 C 98.3 121.5, 104.3 126.7, 106.0 131.0 C 107.7 135.3, 106.3 143.8, 105.0 150.0 C 103.7 156.2, 100.8 165.7, 98.0 168.0 C 95.2 170.3, 90.0 167.7, 88.0 164.0 C 86.0 160.3, 84.8 152.7, 86.0 146.0 C 87.2 139.3, 91.7 126.5, 95.0 124.0 Z', muscle: 'biceps' },
  { d: 'M 215.0 124.0 C 211.7 121.5, 205.7 126.7, 204.0 131.0 C 202.3 135.3, 203.7 143.8, 205.0 150.0 C 206.3 156.2, 209.2 165.7, 212.0 168.0 C 214.8 170.3, 220.0 167.7, 222.0 164.0 C 224.0 160.3, 225.2 152.7, 224.0 146.0 C 222.8 139.3, 218.3 126.5, 215.0 124.0 Z', muscle: 'biceps' },
  { d: 'M 86.0 166.0 C 89.8 162.7, 96.2 166.7, 97.0 172.0 C 97.8 177.3, 93.8 189.7, 91.0 198.0 C 88.2 206.3, 83.5 218.7, 80.0 222.0 C 76.5 225.3, 71.0 223.0, 70.0 218.0 C 69.0 213.0, 71.3 200.7, 74.0 192.0 C 76.7 183.3, 82.2 169.3, 86.0 166.0 Z', muscle: 'forearms' },
  { d: 'M 224.0 166.0 C 220.2 162.7, 213.8 166.7, 213.0 172.0 C 212.2 177.3, 216.2 189.7, 219.0 198.0 C 221.8 206.3, 226.5 218.7, 230.0 222.0 C 233.5 225.3, 239.0 223.0, 240.0 218.0 C 241.0 213.0, 238.7 200.7, 236.0 192.0 C 233.3 183.3, 227.8 169.3, 224.0 166.0 Z', muscle: 'forearms' },
  { d: 'M 68.0 221.0 C 70.8 220.5, 76.8 221.3, 78.0 225.0 C 79.2 228.7, 77.2 239.0, 75.0 243.0 C 72.8 247.0, 67.8 249.5, 65.0 249.0 C 62.2 248.5, 58.7 243.5, 58.0 240.0 C 57.3 236.5, 59.3 231.2, 61.0 228.0 C 62.7 224.8, 65.2 221.5, 68.0 221.0 Z', muscle: '_base' },
  { d: 'M 242.0 221.0 C 239.2 220.5, 233.2 221.3, 232.0 225.0 C 230.8 228.7, 232.8 239.0, 235.0 243.0 C 237.2 247.0, 242.2 249.5, 245.0 249.0 C 247.8 248.5, 251.3 243.5, 252.0 240.0 C 252.7 236.5, 250.7 231.2, 249.0 228.0 C 247.3 224.8, 244.8 221.5, 242.0 221.0 Z', muscle: '_base' },
  { d: 'M 141.5 138.0 C 142.5 135.3, 146.4 136.2, 148.2 136.0 C 150.1 135.8, 151.8 134.2, 152.5 137.0 C 153.2 139.8, 153.1 150.2, 152.5 153.0 C 151.9 155.8, 150.4 154.2, 148.8 154.0 C 147.1 153.8, 143.7 154.7, 142.5 152.0 C 141.3 149.3, 140.5 140.7, 141.5 138.0 Z', muscle: 'abs' },
  { d: 'M 168.5 138.0 C 167.5 135.3, 163.6 136.2, 161.8 136.0 C 159.9 135.8, 158.2 134.2, 157.5 137.0 C 156.8 139.8, 156.9 150.2, 157.5 153.0 C 158.1 155.8, 159.6 154.2, 161.2 154.0 C 162.9 153.8, 166.3 154.7, 167.5 152.0 C 168.7 149.3, 169.5 140.7, 168.5 138.0 Z', muscle: 'abs' },
  { d: 'M 142.5 160.0 C 143.4 157.2, 147.1 158.2, 148.8 158.0 C 150.4 157.8, 151.9 156.0, 152.5 159.0 C 153.1 162.0, 153.0 173.0, 152.5 176.0 C 152.0 179.0, 150.8 177.2, 149.2 177.0 C 147.8 176.8, 144.6 177.8, 143.5 175.0 C 142.4 172.2, 141.6 162.8, 142.5 160.0 Z', muscle: 'abs' },
  { d: 'M 167.5 160.0 C 166.6 157.2, 162.9 158.2, 161.2 158.0 C 159.6 157.8, 158.1 156.0, 157.5 159.0 C 156.9 162.0, 157.0 173.0, 157.5 176.0 C 158.0 179.0, 159.2 177.2, 160.8 177.0 C 162.2 176.8, 165.4 177.8, 166.5 175.0 C 167.6 172.2, 168.4 162.8, 167.5 160.0 Z', muscle: 'abs' },
  { d: 'M 143.5 183.0 C 144.1 180.0, 147.8 181.2, 149.2 181.0 C 150.8 180.8, 152.0 178.8, 152.5 182.0 C 153.0 185.2, 152.9 196.8, 152.5 200.0 C 152.1 203.2, 151.4 201.2, 150.2 201.0 C 149.1 200.8, 146.6 202.0, 145.5 199.0 C 144.4 196.0, 142.9 186.0, 143.5 183.0 Z', muscle: 'abs' },
  { d: 'M 166.5 183.0 C 165.9 180.0, 162.2 181.2, 160.8 181.0 C 159.2 180.8, 158.0 178.8, 157.5 182.0 C 157.0 185.2, 157.1 196.8, 157.5 200.0 C 157.9 203.2, 158.6 201.2, 159.8 201.0 C 160.9 200.8, 163.4 202.0, 164.5 199.0 C 165.6 196.0, 167.1 186.0, 166.5 183.0 Z', muscle: 'abs' },
  { d: 'M 123.0 135.0 C 125.8 129.7, 135.3 132.5, 138.0 138.0 C 140.7 143.5, 138.7 158.0, 139.0 168.0 C 139.3 178.0, 141.8 193.2, 140.0 198.0 C 138.2 202.8, 131.2 201.7, 128.0 197.0 C 124.8 192.3, 121.8 180.3, 121.0 170.0 C 120.2 159.7, 120.2 140.3, 123.0 135.0 Z', muscle: 'obliques' },
  { d: 'M 187.0 135.0 C 184.2 129.7, 174.7 132.5, 172.0 138.0 C 169.3 143.5, 171.3 158.0, 171.0 168.0 C 170.7 178.0, 168.2 193.2, 170.0 198.0 C 171.8 202.8, 178.8 201.7, 182.0 197.0 C 185.2 192.3, 188.2 180.3, 189.0 170.0 C 189.8 159.7, 189.8 140.3, 187.0 135.0 Z', muscle: 'obliques' },
  { d: 'M 141.0 203.0 C 144.8 200.3, 165.2 200.3, 169.0 203.0 C 172.8 205.7, 166.3 215.2, 164.0 219.0 C 161.7 222.8, 158.0 226.0, 155.0 226.0 C 152.0 226.0, 148.3 222.8, 146.0 219.0 C 143.7 215.2, 137.2 205.7, 141.0 203.0 Z', muscle: '_base' },
  { d: 'M 125.0 199.0 C 128.3 196.0, 136.5 195.8, 139.0 204.0 C 141.5 212.2, 140.2 233.0, 140.0 248.0 C 139.8 263.0, 140.0 286.5, 138.0 294.0 C 136.0 301.5, 131.3 299.7, 128.0 293.0 C 124.7 286.3, 119.5 265.8, 118.0 254.0 C 116.5 242.2, 117.8 231.2, 119.0 222.0 C 120.2 212.8, 121.7 202.0, 125.0 199.0 Z', muscle: 'quads' },
  { d: 'M 185.0 199.0 C 181.7 196.0, 173.5 195.8, 171.0 204.0 C 168.5 212.2, 169.8 233.0, 170.0 248.0 C 170.2 263.0, 170.0 286.5, 172.0 294.0 C 174.0 301.5, 178.7 299.7, 182.0 293.0 C 185.3 286.3, 190.5 265.8, 192.0 254.0 C 193.5 242.2, 192.2 231.2, 191.0 222.0 C 189.8 212.8, 188.3 202.0, 185.0 199.0 Z', muscle: 'quads' },
  { d: 'M 143.0 209.0 C 144.8 205.3, 149.7 216.5, 151.0 226.0 C 152.3 235.5, 151.7 254.8, 151.0 266.0 C 150.3 277.2, 148.8 288.3, 147.0 293.0 C 145.2 297.7, 141.2 301.5, 140.0 294.0 C 138.8 286.5, 139.5 262.2, 140.0 248.0 C 140.5 233.8, 141.2 212.7, 143.0 209.0 Z', muscle: 'quads' },
  { d: 'M 167.0 209.0 C 165.2 205.3, 160.3 216.5, 159.0 226.0 C 157.7 235.5, 158.3 254.8, 159.0 266.0 C 159.7 277.2, 161.2 288.3, 163.0 293.0 C 164.8 297.7, 168.8 301.5, 170.0 294.0 C 171.2 286.5, 170.5 262.2, 170.0 248.0 C 169.5 233.8, 168.8 212.7, 167.0 209.0 Z', muscle: 'quads' },
  { d: 'M 127.0 298.0 C 130.3 295.3, 143.7 295.3, 147.0 298.0 C 150.3 300.7, 150.3 311.3, 147.0 314.0 C 143.7 316.7, 130.3 316.7, 127.0 314.0 C 123.7 311.3, 123.7 300.7, 127.0 298.0 Z', muscle: '_base' },
  { d: 'M 183.0 298.0 C 179.7 295.3, 166.3 295.3, 163.0 298.0 C 159.7 300.7, 159.7 311.3, 163.0 314.0 C 166.3 316.7, 179.7 316.7, 183.0 314.0 C 186.3 311.3, 186.3 300.7, 183.0 298.0 Z', muscle: '_base' },
  { d: 'M 125.0 318.0 C 129.0 313.3, 143.0 313.7, 147.0 318.0 C 151.0 322.3, 149.7 334.3, 149.0 344.0 C 148.3 353.7, 145.8 370.7, 143.0 376.0 C 140.2 381.3, 135.3 381.0, 132.0 376.0 C 128.7 371.0, 124.2 355.7, 123.0 346.0 C 121.8 336.3, 121.0 322.7, 125.0 318.0 Z', muscle: 'calves' },
  { d: 'M 185.0 318.0 C 181.0 313.3, 167.0 313.7, 163.0 318.0 C 159.0 322.3, 160.3 334.3, 161.0 344.0 C 161.7 353.7, 164.2 370.7, 167.0 376.0 C 169.8 381.3, 174.7 381.0, 178.0 376.0 C 181.3 371.0, 185.8 355.7, 187.0 346.0 C 188.2 336.3, 189.0 322.7, 185.0 318.0 Z', muscle: 'calves' },
  { d: 'M 131.0 379.0 C 134.0 378.0, 140.5 376.8, 143.0 379.0 C 145.5 381.2, 147.5 388.8, 146.0 392.0 C 144.5 395.2, 137.8 397.7, 134.0 398.0 C 130.2 398.3, 124.5 396.2, 123.0 394.0 C 121.5 391.8, 123.7 387.5, 125.0 385.0 C 126.3 382.5, 128.0 380.0, 131.0 379.0 Z', muscle: '_base' },
  { d: 'M 179.0 379.0 C 176.0 378.0, 169.5 376.8, 167.0 379.0 C 164.5 381.2, 162.5 388.8, 164.0 392.0 C 165.5 395.2, 172.2 397.7, 176.0 398.0 C 179.8 398.3, 185.5 396.2, 187.0 394.0 C 188.5 391.8, 186.3 387.5, 185.0 385.0 C 183.7 382.5, 182.0 380.0, 179.0 379.0 Z', muscle: '_base' },

  // Back figure
  { d: 'M 445.0 21.0 C 449.3 21.0, 454.8 22.0, 458.0 25.0 C 461.2 28.0, 463.5 33.8, 464.0 39.0 C 464.5 44.2, 462.8 51.2, 461.0 56.0 C 459.2 60.8, 455.7 65.3, 453.0 68.0 C 450.3 70.7, 447.7 72.0, 445.0 72.0 C 442.3 72.0, 439.7 70.7, 437.0 68.0 C 434.3 65.3, 430.8 60.8, 429.0 56.0 C 427.2 51.2, 425.5 44.2, 426.0 39.0 C 426.5 33.8, 428.8 28.0, 432.0 25.0 C 435.2 22.0, 440.7 21.0, 445.0 21.0 Z', muscle: '_base' },
  { d: 'M 436.0 68.0 C 439.5 65.3, 450.5 65.3, 454.0 68.0 C 457.5 70.7, 460.5 81.3, 457.0 84.0 C 453.5 86.7, 436.5 86.7, 433.0 84.0 C 429.5 81.3, 432.5 70.7, 436.0 68.0 Z', muscle: '_base' },
  { d: 'M 433.0 79.0 C 436.7 78.0, 442.2 71.8, 444.0 80.0 C 445.8 88.2, 446.5 122.3, 444.0 128.0 C 441.5 133.7, 434.3 119.5, 429.0 114.0 C 423.7 108.5, 413.2 99.7, 412.0 95.0 C 410.8 90.3, 418.5 88.7, 422.0 86.0 C 425.5 83.3, 429.3 80.0, 433.0 79.0 Z', muscle: 'traps' },
  { d: 'M 457.0 79.0 C 453.3 78.0, 447.8 71.8, 446.0 80.0 C 444.2 88.2, 443.5 122.3, 446.0 128.0 C 448.5 133.7, 455.7 119.5, 461.0 114.0 C 466.3 108.5, 476.8 99.7, 478.0 95.0 C 479.2 90.3, 471.5 88.7, 468.0 86.0 C 464.5 83.3, 460.7 80.0, 457.0 79.0 Z', muscle: 'traps' },
  { d: 'M 410.0 94.0 C 407.7 92.5, 401.7 96.2, 398.0 99.0 C 394.3 101.8, 390.2 106.7, 388.0 111.0 C 385.8 115.3, 384.0 121.5, 385.0 125.0 C 386.0 128.5, 390.8 132.2, 394.0 132.0 C 397.2 131.8, 401.0 128.0, 404.0 124.0 C 407.0 120.0, 411.0 113.0, 412.0 108.0 C 413.0 103.0, 412.3 95.5, 410.0 94.0 Z', muscle: 'shoulders' },
  { d: 'M 480.0 94.0 C 482.3 92.5, 488.3 96.2, 492.0 99.0 C 495.7 101.8, 499.8 106.7, 502.0 111.0 C 504.2 115.3, 506.0 121.5, 505.0 125.0 C 504.0 128.5, 499.2 132.2, 496.0 132.0 C 492.8 131.8, 489.0 128.0, 486.0 124.0 C 483.0 120.0, 479.0 113.0, 478.0 108.0 C 477.0 103.0, 477.7 95.5, 480.0 94.0 Z', muscle: 'shoulders' },
  { d: 'M 414.0 108.0 C 416.5 103.7, 424.2 114.3, 429.0 118.0 C 433.8 121.7, 440.7 124.3, 443.0 130.0 C 445.3 135.7, 445.8 148.3, 443.0 152.0 C 440.2 155.7, 430.8 153.3, 426.0 152.0 C 421.2 150.7, 416.0 151.3, 414.0 144.0 C 412.0 136.7, 411.5 112.3, 414.0 108.0 Z', muscle: 'upper-back' },
  { d: 'M 476.0 108.0 C 473.5 103.7, 465.8 114.3, 461.0 118.0 C 456.2 121.7, 449.3 124.3, 447.0 130.0 C 444.7 135.7, 444.2 148.3, 447.0 152.0 C 449.8 155.7, 459.2 153.3, 464.0 152.0 C 468.8 150.7, 474.0 151.3, 476.0 144.0 C 478.0 136.7, 478.5 112.3, 476.0 108.0 Z', muscle: 'upper-back' },
  { d: 'M 407.0 127.0 C 408.2 127.0, 409.2 141.2, 415.0 146.0 C 420.8 150.8, 437.7 150.5, 442.0 156.0 C 446.3 161.5, 444.2 173.8, 441.0 179.0 C 437.8 184.2, 427.8 189.2, 423.0 187.0 C 418.2 184.8, 414.5 172.8, 412.0 166.0 C 409.5 159.2, 408.8 152.5, 408.0 146.0 C 407.2 139.5, 405.8 127.0, 407.0 127.0 Z', muscle: 'lats' },
  { d: 'M 483.0 127.0 C 481.8 127.0, 480.8 141.2, 475.0 146.0 C 469.2 150.8, 452.3 150.5, 448.0 156.0 C 443.7 161.5, 445.8 173.8, 449.0 179.0 C 452.2 184.2, 462.2 189.2, 467.0 187.0 C 471.8 184.8, 475.5 172.8, 478.0 166.0 C 480.5 159.2, 481.2 152.5, 482.0 146.0 C 482.8 139.5, 484.2 127.0, 483.0 127.0 Z', muscle: 'lats' },
  { d: 'M 422.0 184.0 C 426.3 181.5, 439.5 175.3, 443.0 179.0 C 446.5 182.7, 446.5 201.7, 443.0 206.0 C 439.5 210.3, 426.3 207.0, 422.0 205.0 C 417.7 203.0, 417.0 197.5, 417.0 194.0 C 417.0 190.5, 417.7 186.5, 422.0 184.0 Z', muscle: 'lower-back' },
  { d: 'M 468.0 184.0 C 463.7 181.5, 450.5 175.3, 447.0 179.0 C 443.5 182.7, 443.5 201.7, 447.0 206.0 C 450.5 210.3, 463.7 207.0, 468.0 205.0 C 472.3 203.0, 473.0 197.5, 473.0 194.0 C 473.0 190.5, 472.3 186.5, 468.0 184.0 Z', muscle: 'lower-back' },
  { d: 'M 385.0 124.0 C 388.3 121.5, 394.3 126.7, 396.0 131.0 C 397.7 135.3, 396.3 143.8, 395.0 150.0 C 393.7 156.2, 390.8 165.7, 388.0 168.0 C 385.2 170.3, 380.0 167.7, 378.0 164.0 C 376.0 160.3, 374.8 152.7, 376.0 146.0 C 377.2 139.3, 381.7 126.5, 385.0 124.0 Z', muscle: 'triceps' },
  { d: 'M 505.0 124.0 C 501.7 121.5, 495.7 126.7, 494.0 131.0 C 492.3 135.3, 493.7 143.8, 495.0 150.0 C 496.3 156.2, 499.2 165.7, 502.0 168.0 C 504.8 170.3, 510.0 167.7, 512.0 164.0 C 514.0 160.3, 515.2 152.7, 514.0 146.0 C 512.8 139.3, 508.3 126.5, 505.0 124.0 Z', muscle: 'triceps' },
  { d: 'M 376.0 166.0 C 379.8 162.7, 386.2 166.7, 387.0 172.0 C 387.8 177.3, 383.8 189.7, 381.0 198.0 C 378.2 206.3, 373.5 218.7, 370.0 222.0 C 366.5 225.3, 361.0 223.0, 360.0 218.0 C 359.0 213.0, 361.3 200.7, 364.0 192.0 C 366.7 183.3, 372.2 169.3, 376.0 166.0 Z', muscle: 'forearms' },
  { d: 'M 514.0 166.0 C 510.2 162.7, 503.8 166.7, 503.0 172.0 C 502.2 177.3, 506.2 189.7, 509.0 198.0 C 511.8 206.3, 516.5 218.7, 520.0 222.0 C 523.5 225.3, 529.0 223.0, 530.0 218.0 C 531.0 213.0, 528.7 200.7, 526.0 192.0 C 523.3 183.3, 517.8 169.3, 514.0 166.0 Z', muscle: 'forearms' },
  { d: 'M 358.0 221.0 C 360.8 220.5, 366.8 221.3, 368.0 225.0 C 369.2 228.7, 367.2 239.0, 365.0 243.0 C 362.8 247.0, 357.8 249.5, 355.0 249.0 C 352.2 248.5, 348.7 243.5, 348.0 240.0 C 347.3 236.5, 349.3 231.2, 351.0 228.0 C 352.7 224.8, 355.2 221.5, 358.0 221.0 Z', muscle: '_base' },
  { d: 'M 532.0 221.0 C 529.2 220.5, 523.2 221.3, 522.0 225.0 C 520.8 228.7, 522.8 239.0, 525.0 243.0 C 527.2 247.0, 532.2 249.5, 535.0 249.0 C 537.8 248.5, 541.3 243.5, 542.0 240.0 C 542.7 236.5, 540.7 231.2, 539.0 228.0 C 537.3 224.8, 534.8 221.5, 532.0 221.0 Z', muscle: '_base' },
  { d: 'M 415.0 206.0 C 420.7 203.7, 438.2 203.2, 443.0 207.0 C 447.8 210.8, 444.3 222.8, 444.0 229.0 C 443.7 235.2, 444.0 240.7, 441.0 244.0 C 438.0 247.3, 430.8 249.8, 426.0 249.0 C 421.2 248.2, 414.8 243.7, 412.0 239.0 C 409.2 234.3, 408.5 226.5, 409.0 221.0 C 409.5 215.5, 409.3 208.3, 415.0 206.0 Z', muscle: 'glutes' },
  { d: 'M 475.0 206.0 C 469.3 203.7, 451.8 203.2, 447.0 207.0 C 442.2 210.8, 445.7 222.8, 446.0 229.0 C 446.3 235.2, 446.0 240.7, 449.0 244.0 C 452.0 247.3, 459.2 249.8, 464.0 249.0 C 468.8 248.2, 475.2 243.7, 478.0 239.0 C 480.8 234.3, 481.5 226.5, 481.0 221.0 C 480.5 215.5, 480.7 208.3, 475.0 206.0 Z', muscle: 'glutes' },
  { d: 'M 412.0 244.0 C 415.0 242.7, 422.5 249.2, 427.0 250.0 C 431.5 250.8, 437.2 241.2, 439.0 249.0 C 440.8 256.8, 441.0 288.8, 438.0 297.0 C 435.0 305.2, 425.3 301.5, 421.0 298.0 C 416.7 294.5, 414.0 282.7, 412.0 276.0 C 410.0 269.3, 409.0 263.3, 409.0 258.0 C 409.0 252.7, 409.0 245.3, 412.0 244.0 Z', muscle: 'hamstrings' },
  { d: 'M 478.0 244.0 C 475.0 242.7, 467.5 249.2, 463.0 250.0 C 458.5 250.8, 452.8 241.2, 451.0 249.0 C 449.2 256.8, 449.0 288.8, 452.0 297.0 C 455.0 305.2, 464.7 301.5, 469.0 298.0 C 473.3 294.5, 476.0 282.7, 478.0 276.0 C 480.0 269.3, 481.0 263.3, 481.0 258.0 C 481.0 252.7, 481.0 245.3, 478.0 244.0 Z', muscle: 'hamstrings' },
  { d: 'M 416.0 302.0 C 419.5 300.0, 433.5 300.0, 437.0 302.0 C 440.5 304.0, 440.5 312.0, 437.0 314.0 C 433.5 316.0, 419.5 316.0, 416.0 314.0 C 412.5 312.0, 412.5 304.0, 416.0 302.0 Z', muscle: '_base' },
  { d: 'M 474.0 302.0 C 470.5 300.0, 456.5 300.0, 453.0 302.0 C 449.5 304.0, 449.5 312.0, 453.0 314.0 C 456.5 316.0, 470.5 316.0, 474.0 314.0 C 477.5 312.0, 477.5 304.0, 474.0 302.0 Z', muscle: '_base' },
  { d: 'M 414.0 318.0 C 418.2 313.3, 432.8 313.7, 437.0 318.0 C 441.2 322.3, 439.7 334.3, 439.0 344.0 C 438.3 353.7, 435.8 370.7, 433.0 376.0 C 430.2 381.3, 425.5 381.0, 422.0 376.0 C 418.5 371.0, 413.3 355.7, 412.0 346.0 C 410.7 336.3, 409.8 322.7, 414.0 318.0 Z', muscle: 'calves' },
  { d: 'M 476.0 318.0 C 471.8 313.3, 457.2 313.7, 453.0 318.0 C 448.8 322.3, 450.3 334.3, 451.0 344.0 C 451.7 353.7, 454.2 370.7, 457.0 376.0 C 459.8 381.3, 464.5 381.0, 468.0 376.0 C 471.5 371.0, 476.7 355.7, 478.0 346.0 C 479.3 336.3, 480.2 322.7, 476.0 318.0 Z', muscle: 'calves' },
  { d: 'M 421.0 379.0 C 424.0 378.0, 430.5 376.8, 433.0 379.0 C 435.5 381.2, 437.5 388.8, 436.0 392.0 C 434.5 395.2, 427.8 397.7, 424.0 398.0 C 420.2 398.3, 414.5 396.2, 413.0 394.0 C 411.5 391.8, 413.7 387.5, 415.0 385.0 C 416.3 382.5, 418.0 380.0, 421.0 379.0 Z', muscle: '_base' },
  { d: 'M 469.0 379.0 C 466.0 378.0, 459.5 376.8, 457.0 379.0 C 454.5 381.2, 452.5 388.8, 454.0 392.0 C 455.5 395.2, 462.2 397.7, 466.0 398.0 C 469.8 398.3, 475.5 396.2, 477.0 394.0 C 478.5 391.8, 476.3 387.5, 475.0 385.0 C 473.7 382.5, 472.0 380.0, 469.0 379.0 Z', muscle: '_base' },
];

export const MuscleMap: React.FC<MuscleMapProps> = ({
  exerciseId,
  compact = false,
  hideLabels = false,
  bare = false,
  selectedMuscle: controlledSelected,
  onSelectMuscle,
  onSelectExercise,
  readOnly = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const primaryGradId = `primaryGrad-${uid}`;
  const secondaryGradId = `secondaryGrad-${uid}`;
  const inactiveGradId = `inactiveGrad-${uid}`;
  const glowFilterId = `muscleGlow-${uid}`;

  const [internalSelected, setInternalSelected] = useState<GuideMuscleId | null>(null);
  const isControlled = controlledSelected !== undefined;
  const activeSelected = isControlled ? controlledSelected : internalSelected;

  // Reset internal selection when switching exercises
  useEffect(() => {
    if (!isControlled) {
      setInternalSelected(null);
    }
  }, [exerciseId, isControlled]);

  const mapping = useMemo(() => getGuideMuscleMapping(exerciseId), [exerciseId]);
  const primarySet = useMemo(() => new Set<GuideMuscleId>(mapping.primary), [mapping]);
  const secondarySet = useMemo(() => new Set<GuideMuscleId>(mapping.secondary), [mapping]);

  const handleToggleMuscle = (muscle: GuideMuscleId) => {
    const next = activeSelected === muscle ? null : muscle;
    if (!isControlled) {
      setInternalSelected(next);
    }
    onSelectMuscle?.(next);
  };

  const handleClearSelection = () => {
    if (!isControlled) {
      setInternalSelected(null);
    }
    onSelectMuscle?.(null);
  };

  const selectedInfo = activeSelected ? MUSCLE_INFO[activeSelected] : null;
  const selectedRole: 'primary' | 'secondary' | 'explore' | null = activeSelected
    ? primarySet.has(activeSelected)
      ? 'primary'
      : secondarySet.has(activeSelected)
        ? 'secondary'
        : 'explore'
    : null;
  const relatedExercises = useMemo(
    () => (activeSelected ? getExercisesForMuscle(activeSelected, 4) : []),
    [activeSelected]
  );

  // Split paths so selected paths render last (on top) with unclipped glowing outline
  const unselectedPaths = ANATOMY_PATHS.filter((p) => p.muscle !== activeSelected);
  const selectedPaths = activeSelected
    ? ANATOMY_PATHS.filter((p) => p.muscle === activeSelected)
    : [];

  const getPathFill = (muscle: GuideMuscleId | '_base'): string => {
    if (muscle === '_base') return '#3B4250';
    if (primarySet.has(muscle)) return `url(#${primaryGradId})`;
    if (secondarySet.has(muscle)) return `url(#${secondaryGradId})`;
    return `url(#${inactiveGradId})`;
  };

  const renderPath = (item: MusclePathDef, idx: number, isHighlighted: boolean) => {
    const isBase = item.muscle === '_base';
    if (isBase) {
      return (
        <path
          key={`base-${idx}`}
          d={item.d}
          fill="#3B4250"
          data-muscle="_base"
          stroke="#0F1114"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      );
    }

    const muscle = item.muscle as GuideMuscleId;
    const roleLabel = primarySet.has(muscle)
      ? 'primary target'
      : secondarySet.has(muscle)
        ? 'secondary target'
        : 'tap to explore';

    if (readOnly) {
      return (
        <path
          key={`${muscle}-${idx}`}
          d={item.d}
          fill={getPathFill(muscle)}
          data-muscle={muscle}
          stroke="#0F1114"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      );
    }

    return (
      <path
        key={`${muscle}-${idx}`}
        d={item.d}
        fill={getPathFill(muscle)}
        data-muscle={muscle}
        stroke={isHighlighted ? '#4ADE80' : '#0F1114'}
        strokeWidth={isHighlighted ? 2.5 : 2}
        strokeLinejoin="round"
        strokeLinecap="round"
        filter={isHighlighted ? `url(#${glowFilterId})` : undefined}
        role="button"
        tabIndex={0}
        aria-pressed={isHighlighted}
        aria-label={`${GUIDE_MUSCLE_LABELS[muscle]} (${roleLabel})`}
        className="cursor-pointer outline-none transition-[filter] duration-150 hover:brightness-125 active:brightness-150"
        onClick={(e) => {
          e.stopPropagation();
          handleToggleMuscle(muscle);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            handleToggleMuscle(muscle);
          }
        }}
      />
    );
  };

  const content = (
    <div className={bare ? 'space-y-3' : 'space-y-3.5'}>
      {!bare && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#22C55E]">
            Muscles Worked
          </span>
          <span className="text-[10px] font-medium text-[#71717A]">
            Tap any muscle
          </span>
        </div>
      )}

      {/* Smooth Curved Interactive Front & Back Anatomical SVG */}
      <div className="w-full flex flex-col items-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 600 440"
          className={`w-full h-auto mx-auto select-none ${compact ? 'max-w-[260px]' : 'max-w-[380px]'}`}
          role={readOnly ? 'img' : 'group'}
          aria-label="Interactive front and back anatomical muscle map"
        >
          <defs>
            <linearGradient id={primaryGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4ADE80" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <linearGradient id={secondaryGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#15803D" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id={inactiveGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#363E4D" />
              <stop offset="100%" stopColor="#232832" />
            </linearGradient>
            <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#4ADE80" floodOpacity="0.9" />
            </filter>
          </defs>

          <g>
            {unselectedPaths.map((p, idx) => renderPath(p, idx, false))}
            {selectedPaths.map((p, idx) => renderPath(p, idx, true))}
          </g>

          <text
            x="155"
            y="422"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="12"
            fontWeight="600"
            letterSpacing="1.5"
            fill="#6B7280"
          >
            FRONT
          </text>
          <text
            x="445"
            y="422"
            textAnchor="middle"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="12"
            fontWeight="600"
            letterSpacing="1.5"
            fill="#6B7280"
          >
            BACK
          </text>
          <circle cx="242" cy="420" r="5" fill="#22C55E" />
          <text
            x="252"
            y="424"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11"
            fill="#D1D5DB"
          >
            Primary
          </text>
          <circle cx="312" cy="420" r="5" fill="#22C55E" fillOpacity="0.52" />
          <text
            x="322"
            y="424"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="11"
            fill="#9CA3AF"
          >
            Secondary
          </text>
        </svg>

        {!readOnly && !activeSelected && (
          <p className="text-[11px] text-[#71717A] -mt-1">
            Tap any muscle to learn what it does
          </p>
        )}
      </div>

      {/* Expandable Sleek Dark Muscle Info Card */}
      {!readOnly && selectedInfo && activeSelected && selectedRole && (
        <div
          className="bg-[#14171B] border border-[#22C55E]/30 rounded-2xl p-4 space-y-3.5 text-left"
          role="region"
          aria-label={`${selectedInfo.name} details`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h5 className="text-sm font-extrabold text-white leading-snug">
                  {selectedInfo.name}
                </h5>
                <span
                  className={
                    selectedRole === 'primary'
                      ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#22C55E]/20 text-[#4ADE80] border border-[#22C55E]/40'
                      : selectedRole === 'secondary'
                        ? 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#22C55E]/10 text-[#86EFAC] border border-[#22C55E]/25'
                        : 'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#232832] text-[#A1A1AA] border border-[#363E4D]'
                  }
                >
                  {selectedRole === 'primary'
                    ? 'Primary target'
                    : selectedRole === 'secondary'
                      ? 'Secondary target'
                      : 'Explore muscle'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearSelection}
              aria-label="Close muscle info"
              className="shrink-0 w-7 h-7 rounded-full bg-[#1C2128] border border-[#2A303B] text-[#A1A1AA] hover:text-white flex items-center justify-center active:scale-95 transition-all"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#22C55E]">
              What it does
            </div>
            <p className="text-xs text-[#D4D4D8] leading-relaxed">
              {selectedInfo.whatItDoes}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#22C55E]">
              Everyday uses
            </div>
            <ul className="space-y-1 pl-4 list-disc marker:text-[#22C55E]">
              {selectedInfo.everydayUses.map((use, idx) => (
                <li key={idx} className="text-xs text-[#D4D4D8] leading-relaxed">
                  {use}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#0F1114] border border-[#22C55E]/20 px-3 py-2.5">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#4ADE80] mr-1.5">
              Quick tip:
            </span>
            <span className="text-xs text-[#E4E4E7] leading-relaxed">
              {selectedInfo.trainingTip}
            </span>
          </div>

          {relatedExercises.length > 0 && (
            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#22C55E]">
                Exercises that hit this muscle
              </div>
              <div className="flex flex-wrap gap-1.5">
                {relatedExercises.map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    disabled={!onSelectExercise}
                    onClick={() => onSelectExercise?.(ex.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all ${
                      onSelectExercise
                        ? 'bg-[#181C22] border-[#2A303B] text-white hover:border-[#4ADE80] hover:text-[#4ADE80] active:scale-95 cursor-pointer'
                        : 'bg-[#181C22] border-[#2A303B] text-[#D4D4D8] cursor-default'
                    }`}
                  >
                    {ex.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Optional compact labels when rendered standalone (e.g., CustomPlanSection) */}
      {!hideLabels && (
        <div className="space-y-1.5 pt-2 border-t border-[#23272F]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#22C55E] mr-0.5">
              Primary
            </span>
            {mapping.primary.length > 0 ? (
              mapping.primary.map((m) => {
                const isSelected = activeSelected === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleToggleMuscle(m)}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#1A1E24] border transition-colors ${
                      isSelected
                        ? 'border-[#4ADE80] text-white'
                        : 'border-[#2A2F38] text-white hover:border-[#22C55E]/60'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                    {GUIDE_MUSCLE_LABELS[m]}
                  </button>
                );
              })
            ) : (
              <span className="text-[11px] text-[#A1A1AA]">Full body</span>
            )}
          </div>

          {mapping.secondary.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]/80 mr-0.5">
                Secondary
              </span>
              {mapping.secondary.map((m) => {
                const isSelected = activeSelected === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleToggleMuscle(m)}
                    className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#1A1E24] border transition-colors ${
                      isSelected
                        ? 'border-[#4ADE80] text-white'
                        : 'border-[#2A2F38] text-[#D4D4D8] hover:border-[#22C55E]/60'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]/55" />
                    {GUIDE_MUSCLE_LABELS[m]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (bare) return content;

  return (
    <div className="rounded-2xl bg-[#0F1114] border border-[#23272F] p-4">
      {content}
    </div>
  );
};
