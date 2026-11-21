
import { Card } from "./Card";

export interface HandResult {
  score: number;
  name: string;
  winningCards: Card[];
}

type EvaluatedHand = {
  score: number;
  name: string;
  winningCards: Card[];
};

export default class HandEvaluator {
  static evaluate(
    hand: Card[],
    community: Card[],
  ): HandResult {
    const allCards = [...hand, ...community];

    if (allCards.length < 5) {
      return this.evaluateFive(allCards);
    }

    const combinations = this.getCombinations(
      allCards,
      5,
    );

    let bestResult: EvaluatedHand | null = null;

    for (const combination of combinations) {
      const result = this.evaluateFive(combination);

      if (
        !bestResult ||
        result.score > bestResult.score
      ) {
        bestResult = result;
      }
    }

    return bestResult!;
  }

  /**
   * Evaluate exactly 5 cards
   */
  private static evaluateFive(
    cards: Card[],
  ): EvaluatedHand {
    const values = cards
      .map((card) => this.rankValue(card.rank))
      .sort((a, b) => b - a);

    const rankCount = this.count(values);
    const groups = Object.entries(rankCount)
      .map(([rank, count]) => ({
        rank: Number(rank),
        count,
      }))
      .sort(
        (a, b) =>
          b.count - a.count ||
          b.rank - a.rank,
      );

    const isFlush =
      cards.every(
        (card) => card.suit === cards[0].suit,
      );

    const straightHigh =
      this.getStraightHigh(values);

    const isStraight = straightHigh !== 0;

    /**
     * STRAIGHT FLUSH
     */
    if (isFlush && isStraight) {
      return this.result(
        8,
        "STRAIGHT FLUSH",
        [straightHigh],
        cards,
      );
    }

    /**
     * FOUR OF A KIND
     */
    if (groups[0]?.count === 4) {
      const quad = groups[0].rank;
      const kicker = groups[1].rank;

      return this.result(
        7,
        "FOUR OF A KIND",
        [quad, kicker],
        cards,
      );
    }

    /**
     * FULL HOUSE
     */
    if (
      groups[0]?.count === 3 &&
      groups[1]?.count === 2
    ) {
      return this.result(
        6,
        "FULL HOUSE",
        [groups[0].rank, groups[1].rank],
        cards,
      );
    }

    /**
     * FLUSH
     */
    if (isFlush) {
      return this.result(
        5,
        "FLUSH",
        values,
        cards,
      );
    }

    /**
     * STRAIGHT
     */
    if (isStraight) {
      return this.result(
        4,
        "STRAIGHT",
        [straightHigh],
        cards,
      );
    }

    /**
     * THREE OF A KIND
     */
    if (groups[0]?.count === 3) {
      const kickers = groups
        .filter((group) => group.count === 1)
        .map((group) => group.rank)
        .sort((a, b) => b - a);

      return this.result(
        3,
        "THREE OF A KIND",
        [groups[0].rank, ...kickers],
        cards,
      );
    }

    /**
     * TWO PAIR
     */
    if (
      groups[0]?.count === 2 &&
      groups[1]?.count === 2
    ) {
      const highPair = Math.max(
        groups[0].rank,
        groups[1].rank,
      );

      const lowPair = Math.min(
        groups[0].rank,
        groups[1].rank,
      );

      const kicker = groups
        .filter((group) => group.count === 1)
        .map((group) => group.rank)[0];

      return this.result(
        2,
        "TWO PAIR",
        [highPair, lowPair, kicker],
        cards,
      );
    }

    /**
     * ONE PAIR
     */
    if (groups[0]?.count === 2) {
      const kickers = groups
        .filter((group) => group.count === 1)
        .map((group) => group.rank)
        .sort((a, b) => b - a);

      return this.result(
        1,
        "PAIR",
        [groups[0].rank, ...kickers],
        cards,
      );
    }

    /**
     * HIGH CARD
     */
    return this.result(
      0,
      "HIGH CARD",
      values,
      cards,
    );
  }

  /**
   * Create comparable score
   */
  private static result(
    category: number,
    name: string,
    kickers: number[],
    cards: Card[],
  ): EvaluatedHand {
    const normalizedKickers = [
      ...kickers,
      0,
      0,
      0,
      0,
      0,
    ].slice(0, 5);

    let score = category;

    for (const value of normalizedKickers) {
      score = score * 15 + value;
    }

    return {
      score,
      name,
      winningCards: cards,
    };
  }

  /**
   * Count values
   */
  private static count(
    arr: number[],
  ): Record<number, number> {
    const result: Record<number, number> = {};

    for (const item of arr) {
      result[item] = (result[item] || 0) + 1;
    }

    return result;
  }

  /**
   * Rank value
   */
  private static rankValue(
    rank: string,
  ): number {
    switch (rank) {
      case "A":
        return 14;
      case "K":
        return 13;
      case "Q":
        return 12;
      case "J":
        return 11;
      default:
        return Number(rank);
    }
  }

  /**
   * Detect straight and return highest rank
   * Handles A2345
   */
  private static getStraightHigh(
    values: number[],
  ): number {
    const unique = [
      ...new Set(values),
    ].sort((a, b) => b - a);

    // Ace can also be used as 1
    if (unique.includes(14)) {
      unique.push(1);
    }

    for (let i = 0; i <= unique.length - 5; i++) {
      const sequence = unique.slice(i, i + 5);

      if (
        sequence[0] - sequence[4] === 4 &&
        new Set(sequence).size === 5
      ) {
        return sequence[0];
      }
    }

    return 0;
  }

  /**
   * Generate combinations
   */
  private static getCombinations<T>(
    array: T[],
    size: number,
  ): T[][] {
    const result: T[][] = [];

    const generate = (
      start: number,
      current: T[],
    ) => {
      if (current.length === size) {
        result.push([...current]);
        return;
      }

      for (
        let i = start;
        i <= array.length - (size - current.length);
        i++
      ) {
        current.push(array[i]);

        generate(i + 1, current);

        current.pop();
      }
    };

    generate(0, []);

    return result;
  }
}
