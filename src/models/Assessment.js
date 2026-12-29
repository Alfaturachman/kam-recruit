const pool = require('../config/database');

class Assessment {
  static async record(connection, { candidateId, evaluatorName = 'HRD Recruiter', decision, notes = '-' }) {
    const db = connection || pool;
    const [result] = await db.query(
      `INSERT INTO interview_assessments (candidate_id, evaluator_name, decision, notes)
       VALUES (?, ?, ?, ?)`,
      [candidateId, evaluatorName, decision, notes]
    );
    return result.insertId;
  }

  static async findByCandidateId(candidateId) {
    const [rows] = await pool.query(
      'SELECT * FROM interview_assessments WHERE candidate_id = ? ORDER BY id DESC',
      [candidateId]
    );
    return rows;
  }
}

module.exports = Assessment;

